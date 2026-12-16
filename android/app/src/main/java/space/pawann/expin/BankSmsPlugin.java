package space.pawann.expin;

import android.Manifest;
import android.database.Cursor;
import android.os.Build;
import android.provider.Telephony;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONObject;

import java.util.Calendar;

@CapacitorPlugin(
    name = "BankSms",
    permissions = {
        @Permission(alias = "sms", strings = { Manifest.permission.RECEIVE_SMS }),
        @Permission(alias = "inbox", strings = { Manifest.permission.READ_SMS }),
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class BankSmsPlugin extends Plugin {
    private static final String PERMISSION_PREFERENCES = "bank_sms_permission_state";
    private static final String LAUNCH_PERMISSION_ASKED = "launch_permission_asked";
    private static final int MAX_INBOX_SCAN = 500;

    @PluginMethod
    public void requestAccess(PluginCall call) {
        Boolean firstLaunch = call.getBoolean("firstLaunch", false);
        if (Boolean.TRUE.equals(firstLaunch)) {
            getContext()
                .getSharedPreferences(PERMISSION_PREFERENCES, 0)
                .edit()
                .putBoolean(LAUNCH_PERMISSION_ASKED, true)
                .apply();
        }
        // Inbox access is opt-in and requested separately from "Sync today", so
        // the first prompt stays limited to incoming alerts and notifications.
        requestPermissionForAliases(
            new String[] { "sms", "notifications" },
            call,
            "permissionsResult"
        );
    }

    @PermissionCallback
    private void permissionsResult(PluginCall call) {
        JSObject result = permissionStatus();
        call.resolve(result);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(permissionStatus());
    }

    @PluginMethod
    public void setEnabled(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        if (enabled == null) {
            call.reject("The enabled value is required.");
            return;
        }
        if (enabled && getPermissionState("sms") != PermissionState.GRANTED) {
            call.reject("SMS permission is required before enabling bank alert import.");
            return;
        }
        BankSmsStore.setEnabled(getContext(), enabled);
        call.resolve(permissionStatus());
    }

    @PluginMethod
    public void getInbox(PluginCall call) {
        JSObject result = new JSObject();
        result.put("transactions", BankSmsStore.getItems(getContext(), "auto"));
        result.put("reviews", BankSmsStore.getItems(getContext(), "review"));
        result.put("pending", BankSmsStore.getItems(getContext(), "pending"));
        call.resolve(result);
    }

    /**
     * Read the phone's SMS inbox for the current day only, queue anything that
     * looks financial, and let the JS layer run it through the AI. Requires
     * READ_SMS, which the user grants on demand from Settings.
     */
    @PluginMethod
    public void syncToday(PluginCall call) {
        if (getPermissionState("inbox") != PermissionState.GRANTED) {
            call.reject("Allow message access to import today's bank alerts.");
            return;
        }

        long startOfDay = startOfDayMillis(call.getString("date"));
        int scanned = 0;
        int stored = 0;
        Cursor cursor = null;

        try {
            cursor = getContext().getContentResolver().query(
                Telephony.Sms.Inbox.CONTENT_URI,
                new String[] {
                    Telephony.Sms.ADDRESS,
                    Telephony.Sms.BODY,
                    Telephony.Sms.DATE
                },
                Telephony.Sms.DATE + " >= ?",
                new String[] { String.valueOf(startOfDay) },
                Telephony.Sms.DATE + " DESC"
            );

            if (cursor != null) {
                while (cursor.moveToNext() && scanned < MAX_INBOX_SCAN) {
                    scanned += 1;
                    String address = cursor.getString(0);
                    String body = cursor.getString(1);
                    long receivedAt = cursor.getLong(2);

                    JSONObject item = SmsTransactionParser.candidate(address, body, receivedAt, "inbox");
                    if (item == null) continue;
                    if (BankSmsStore.add(getContext(), item)) stored += 1;
                }
            }
        } catch (SecurityException exception) {
            call.reject("Message access was denied. Allow it in Android settings and try again.");
            return;
        } catch (Exception exception) {
            android.util.Log.e("BankSmsPlugin", "Could not read today's messages.", exception);
            call.reject("Could not read today's messages.");
            return;
        } finally {
            if (cursor != null) cursor.close();
        }

        JSObject result = new JSObject();
        result.put("scanned", scanned);
        result.put("stored", stored);
        call.resolve(result);
    }

    @PluginMethod
    public void requestInboxAccess(PluginCall call) {
        if (getPermissionState("inbox") == PermissionState.GRANTED) {
            call.resolve(permissionStatus());
            return;
        }
        requestPermissionForAlias("inbox", call, "inboxResult");
    }

    @PermissionCallback
    private void inboxResult(PluginCall call) {
        call.resolve(permissionStatus());
    }

    private static long startOfDayMillis(String isoDate) {
        Calendar calendar = Calendar.getInstance();
        calendar.set(Calendar.HOUR_OF_DAY, 0);
        calendar.set(Calendar.MINUTE, 0);
        calendar.set(Calendar.SECOND, 0);
        calendar.set(Calendar.MILLISECOND, 0);

        if (isoDate != null) {
            String[] parts = isoDate.split("-");
            if (parts.length == 3) {
                try {
                    calendar.set(
                        Integer.parseInt(parts[0]),
                        Integer.parseInt(parts[1]) - 1,
                        Integer.parseInt(parts[2])
                    );
                } catch (NumberFormatException ignored) {
                    // Fall back to today.
                }
            }
        }
        return calendar.getTimeInMillis();
    }

    @PluginMethod
    public void acknowledgeItems(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids == null) {
            call.reject("Transaction ids are required.");
            return;
        }
        BankSmsStore.remove(getContext(), ids);
        call.resolve();
    }

    @PluginMethod
    public void updateItem(PluginCall call) {
        String id = call.getString("id");
        JSObject patch = call.getObject("patch");
        if (id == null || id.isEmpty() || patch == null) {
            call.reject("An item id and patch object are required.");
            return;
        }
        JSObject result = new JSObject();
        result.put("updated", BankSmsStore.update(getContext(), id, patch));
        call.resolve(result);
    }

    @PluginMethod
    public void clearInbox(PluginCall call) {
        BankSmsStore.clearItems(getContext());
        call.resolve();
    }

    private JSObject permissionStatus() {
        JSObject result = new JSObject();
        result.put("smsGranted", getPermissionState("sms") == PermissionState.GRANTED);
        result.put("inboxGranted", getPermissionState("inbox") == PermissionState.GRANTED);
        result.put(
            "notificationsGranted",
            Build.VERSION.SDK_INT < 33
                || getPermissionState("notifications") == PermissionState.GRANTED
        );
        result.put("enabled", BankSmsStore.isEnabled(getContext()));
        result.put(
            "launchPermissionAsked",
            getContext()
                .getSharedPreferences(PERMISSION_PREFERENCES, 0)
                .getBoolean(LAUNCH_PERMISSION_ASKED, false)
        );
        return result;
    }
}
