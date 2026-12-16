package space.pawann.expin;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Iterator;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Set;

final class BankSmsStore {
    private static final String PREFS = "expin_bank_sms";
    private static final String ITEMS = "items";
    private static final String SEEN = "seen";
    private static final String HISTORY = "history";
    private static final String ENABLED = "enabled";
    private static final int MAX_SEEN_IDS = 1000;
    private static final int MAX_HISTORY_ITEMS = 300;
    private static final int MAX_TEXT_ITEMS = 40;
    private static final long TEXT_TTL_MS = 24L * 60L * 60L * 1000L;
    private static final String STATUS_PENDING = "pending";

    private BankSmsStore() {}

    static boolean isEnabled(Context context) {
        return preferences(context).getBoolean(ENABLED, false);
    }

    static void setEnabled(Context context, boolean enabled) {
        preferences(context).edit().putBoolean(ENABLED, enabled).apply();
    }

    static synchronized boolean add(Context context, JSONObject item) throws JSONException {
        SharedPreferences prefs = preferences(context);
        String id = item.optString("id", "");
        if (id.isEmpty()) return false;

        JSONArray items = readArray(prefs.getString(ITEMS, "[]"));
        JSONArray history = readArray(prefs.getString(HISTORY, "[]"));
        Set<String> seen = readStringArray(prefs.getString(SEEN, "[]"));
        if (seen.contains(id)) return false;

        DuplicateMatch duplicate = STATUS_PENDING.equals(item.optString("status"))
            ? null
            : findPossibleDuplicate(history, item);
        if (duplicate != null) {
            item.put("status", "review");
            item.put("duplicateOf", duplicate.item.optString("id"));
            item.put("duplicateSource", duplicate.item.optString("source"));
            item.put("duplicateSender", duplicate.item.optString("sender"));
            item.put("duplicateMerchant", duplicate.item.optString("merchant"));
            item.put("duplicateMatch", duplicate.kind);
            item.put(
                "reason",
                "reference".equals(duplicate.kind)
                    ? "This looks like the same transaction reported by another provider. Use the existing entry or add it separately."
                    : "A different provider reported a similar amount and description nearby in time. Check whether this is already recorded."
            );
        }

        items.put(item);
        pruneTexts(items);
        pruneTexts(history);
        history.put(new JSONObject(item.toString()));
        while (history.length() > MAX_HISTORY_ITEMS) history.remove(0);
        seen.add(id);
        while (seen.size() > MAX_SEEN_IDS) {
            Iterator<String> oldest = seen.iterator();
            if (!oldest.hasNext()) break;
            oldest.next();
            oldest.remove();
        }

        JSONArray seenArray = new JSONArray();
        for (String seenId : seen) seenArray.put(seenId);
        prefs.edit()
            .putString(ITEMS, items.toString())
            .putString(HISTORY, history.toString())
            .putString(SEEN, seenArray.toString())
            .apply();
        return true;
    }

    static synchronized JSONArray getItems(Context context, String status) {
        JSONArray source = readArray(preferences(context).getString(ITEMS, "[]"));
        JSONArray result = new JSONArray();
        for (int i = 0; i < source.length(); i++) {
            JSONObject item = source.optJSONObject(i);
            if (item != null && status.equals(item.optString("status"))) result.put(item);
        }
        return result;
    }

    static synchronized void remove(Context context, JSONArray ids) {
        Set<String> removeIds = new HashSet<>();
        for (int i = 0; i < ids.length(); i++) {
            String id = ids.optString(i, "");
            if (!id.isEmpty()) removeIds.add(id);
        }

        SharedPreferences prefs = preferences(context);
        JSONArray source = readArray(prefs.getString(ITEMS, "[]"));
        JSONArray retained = new JSONArray();
        for (int i = 0; i < source.length(); i++) {
            JSONObject item = source.optJSONObject(i);
            if (item != null && !removeIds.contains(item.optString("id"))) retained.put(item);
        }
        prefs.edit().putString(ITEMS, retained.toString()).apply();
    }

    static synchronized void clearItems(Context context) {
        preferences(context)
            .edit()
            .putString(ITEMS, "[]")
            .putString(SEEN, "[]")
            .putString(HISTORY, "[]")
            .apply();
    }

    /**
     * Merge an AI result (or any other correction) into a queued item.
     * A JSON null value removes the key, which is how the redacted message
     * text is deleted once it has been analyzed.
     */
    static synchronized boolean update(Context context, String id, JSONObject patch) {
        if (id == null || id.isEmpty() || patch == null) return false;

        SharedPreferences prefs = preferences(context);
        JSONArray items = readArray(prefs.getString(ITEMS, "[]"));
        if (!applyPatch(items, id, patch)) return false;

        JSONArray history = readArray(prefs.getString(HISTORY, "[]"));
        applyPatch(history, id, patch);

        prefs.edit()
            .putString(ITEMS, items.toString())
            .putString(HISTORY, history.toString())
            .apply();
        return true;
    }

    private static boolean applyPatch(JSONArray array, String id, JSONObject patch) {
        for (int i = 0; i < array.length(); i++) {
            JSONObject item = array.optJSONObject(i);
            if (item == null || !id.equals(item.optString("id"))) continue;

            Iterator<String> keys = patch.keys();
            while (keys.hasNext()) {
                String key = keys.next();
                if ("id".equals(key)) continue;
                Object value = patch.opt(key);
                try {
                    if (value == null || value == JSONObject.NULL) item.remove(key);
                    else item.put(key, value);
                } catch (JSONException ignored) {
                    // Keep the remaining patch fields if one value is malformed.
                }
            }
            return true;
        }
        return false;
    }

    /** Keep redacted text only on the newest items and for at most 24 hours. */
    private static void pruneTexts(JSONArray items) {
        long cutoff = System.currentTimeMillis() - TEXT_TTL_MS;
        int kept = 0;
        for (int i = items.length() - 1; i >= 0; i--) {
            JSONObject item = items.optJSONObject(i);
            if (item == null || !item.has("text")) continue;
            boolean fresh = item.optLong("receivedAt", 0) >= cutoff;
            if (kept < MAX_TEXT_ITEMS && fresh) {
                kept++;
            } else {
                item.remove("text");
            }
        }
    }

    private static DuplicateMatch findPossibleDuplicate(JSONArray history, JSONObject item) {
        String source = item.optString("source");
        long receivedAt = item.optLong("receivedAt", 0);
        if (!isKnownSource(source) || receivedAt <= 0 || !item.optBoolean("settled", true)) {
            return null;
        }

        for (int i = history.length() - 1; i >= 0; i--) {
            JSONObject previous = history.optJSONObject(i);
            if (previous == null || source.equals(previous.optString("source"))
                || !isKnownSource(previous.optString("source"))
                || !"auto".equals(previous.optString("status"))
                || !previous.optBoolean("settled", true)
            ) continue;

            String match = BankSmsDuplicateMatcher.match(
                source,
                item.optString("type"),
                item.optDouble("amount", -1),
                receivedAt,
                item.optString("referenceHash"),
                item.optString("merchant"),
                previous.optString("source"),
                previous.optString("type"),
                previous.optDouble("amount", -1),
                previous.optLong("receivedAt", 0),
                previous.optString("referenceHash"),
                previous.optString("merchant")
            );
            if (match != null) {
                return new DuplicateMatch(previous, match);
            }
        }
        return null;
    }

    private static final class DuplicateMatch {
        final JSONObject item;
        final String kind;

        DuplicateMatch(JSONObject item, String kind) {
            this.item = item;
            this.kind = kind;
        }
    }

    private static boolean isKnownSource(String source) {
        return "bank".equals(source) || "payment_app".equals(source);
    }

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static JSONArray readArray(String value) {
        try {
            return new JSONArray(value);
        } catch (org.json.JSONException exception) {
            Log.e("BankSmsStore", "Could not read locally stored SMS transaction data.", exception);
            return new JSONArray();
        }
    }

    private static Set<String> readStringArray(String value) {
        JSONArray array = readArray(value);
        Set<String> result = new LinkedHashSet<>();
        for (int i = 0; i < array.length(); i++) result.add(array.optString(i));
        return result;
    }
}
