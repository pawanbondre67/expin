package space.pawann.expin;

import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class SmsTransactionParser {
    private static final Pattern AMOUNT_PATTERN = Pattern.compile(
        "(?i)(?:₹\\s*|\\bINR\\s*|\\bRs\\.?\\s*)([0-9][0-9,]*(?:\\.\\d{1,2})?)"
    );
    private static final Pattern MERCHANT_PATTERN = Pattern.compile(
        "(?i)\\b(?:at|to|from|via)\\s+([A-Za-z0-9&*'()._-]+(?:\\s+[A-Za-z0-9&*'()._-]+){0,3})"
    );
    private static final Pattern TRANSFER_RECIPIENT_PATTERN = Pattern.compile(
        "(?i)\\b(?:credited\\s+to|paid\\s+to|sent\\s+to|transferred\\s+to|transfer(?:red)?\\s+to)\\s+"
            + "([A-Za-z][A-Za-z0-9&*'()._-]*(?:\\s+[A-Za-z][A-Za-z0-9&*'()._-]*){0,3})"
    );
    private static final Pattern MERCHANT_AT_PATTERN = Pattern.compile(
        "(?i)\\b(?:spent\\s+at|purchase\\s+at|paid\\s+at|transaction\\s+at|at)\\s+"
            + "([A-Za-z][A-Za-z0-9&*'()._-]*(?:\\s+[A-Za-z][A-Za-z0-9&*'()._-]*){0,3})"
    );
    private static final Pattern MERCHANT_FROM_PATTERN = Pattern.compile(
        "(?i)\\b(?:received\\s+from|credited\\s+by|from)\\s+"
            + "([A-Za-z][A-Za-z0-9&*'()._-]*(?:\\s+[A-Za-z][A-Za-z0-9&*'()._-]*){0,3})"
    );
    private static final Pattern MERCHANT_END_PATTERN = Pattern.compile(
        "(?i)\\b(?:via|on|ref(?:erence)?|txn|transaction|available|avl|balance|a/c|acct|account)\\b"
    );
    private static final Pattern OTP_PATTERN = Pattern.compile(
        "(?i)\\b(?:OTP|one[- ]time password|verification code)\\b"
    );
    private static final Pattern DEBIT_PATTERN = Pattern.compile(
        "(?i)\\b(?:debited|debit|spent|withdrawn|withdrawal|purchase|paid|sent|transferred|transfer|deducted|charged)\\b"
    );
    private static final Pattern CREDIT_PATTERN = Pattern.compile(
        "(?i)\\b(?:credited|credit|received|deposited|refund|reversed|cashback)\\b"
    );
    private static final Pattern CREDIT_TO_RECIPIENT_PATTERN = Pattern.compile(
        "(?i)\\b(?:credited\\s+to|paid\\s+to|sent\\s+to|transferred\\s+to|transfer(?:red)?\\s+to|debited\\s+from\\s+.{1,60}\\s+to)\\b"
    );
    private static final Pattern OUTGOING_TRANSFER_PATTERN = Pattern.compile(
        "(?i)\\b(?:UPI|IMPS|NEFT|RTGS|fund\\s+transfer|beneficiary|VPA)\\b"
    );
    private static final Pattern REVERSAL_PATTERN = Pattern.compile(
        "(?i)\\b(?:refund|reversed|reversal|cashback)\\b"
    );
    private static final Pattern UNSETTLED_PATTERN = Pattern.compile(
        "(?i)\\b(?:failed|failure|declined|pending|cancelled|canceled)\\b"
    );
    private static final Pattern FINANCIAL_SENDER_PATTERN = Pattern.compile(
        "(?i)(?:bank|state.?bank|sbi|hdfc|icici|axis|kotak|idfc|indusind|yesbank|bob|canara|pnb|unionbk|federal|rbl|boi|paytm|phonepe|google.?pay|gpay|amazon.?pay|mobikwik|freecharge|bharatpe|cred)"
    );
    private static final Pattern PAYMENT_APP_SENDER_PATTERN = Pattern.compile(
        "(?i)(?:paytm|phonepe|google.?pay|gpay|amazon.?pay|mobikwik|freecharge|bharatpe|cred)"
    );
    private static final Pattern BANK_SENDER_PATTERN = Pattern.compile(
        "(?i)(?:bank|state.?bank|sbi|hdfc|icici|axis|kotak|idfc|indusind|yesbank|bob|canara|pnb|unionbk|federal|rbl|boi)"
    );
    private static final Pattern REFERENCE_PATTERN = Pattern.compile(
        "(?i)\\b(?:upi\\s*)?(?:ref(?:erence)?\\.?(?:\\s*(?:no\\.?|number))?|rrn|utr|imps\\s*ref(?:erence)?\\.?|txn\\.?(?:\\s*(?:id\\.?|no\\.?))?|transaction\\s*(?:id\\.?|no\\.?))"
            + "\\s*[:#-]?\\s*([a-z0-9]{6,24})\\b"
    );

    // Redaction patterns used before a message may leave the device for AI analysis.
    private static final Pattern BALANCE_TEXT_PATTERN = Pattern.compile(
        "(?i)\\b(?:avl|available|closing|current|updated|total)\\s+bal(?:ance)?\\b(?:\\s*(?:is|:|=))?\\s*(?:rs\\.?|inr|₹)?\\s*[\\d,]+(?:\\.\\d{1,2})?[^.;|]*"
    );
    private static final Pattern ACCOUNT_TEXT_PATTERN = Pattern.compile(
        "(?i)((?:a/c|acct|account|card)(?:\\s*(?:no\\.?|number|ending|xx+|x{2,}))?\\s*[:#-]?\\s*[xX*]*\\s*)\\d(?:[\\s-]*\\d){2,}"
    );
    private static final Pattern LONG_DIGITS_TEXT_PATTERN = Pattern.compile("\\b\\d{6,}\\b");
    private static final Pattern REFERENCE_TEXT_PATTERN = Pattern.compile(
        "(?i)\\b(?:upi\\s*)?(?:ref(?:erence)?|rrn|utr|txn|transaction)(?:\\.?\\s*(?:no\\.?|number|id))?\\s*[:#-]?\\s*[a-z0-9]{6,}\\b"
    );
    private static final Pattern UPI_HANDLE_TEXT_PATTERN = Pattern.compile(
        "(?i)\\b([a-z0-9._-]{3,})@([a-z]{2,})\\b"
    );
    private static final Pattern URL_TEXT_PATTERN = Pattern.compile("(?i)https?://\\S+");
    private static final Pattern PHONE_TEXT_PATTERN = Pattern.compile(
        "\\b(?:\\+?91[\\s-]?)?[6-9]\\d{9}\\b"
    );
    private static final int MAX_AI_TEXT_LENGTH = 400;

    private SmsTransactionParser() {}

    /**
     * Store-worthy item for a captured message.
     *
     * The local parser is only a hint now: a strict parse is kept as the
     * fallback, and anything that looks financial but that the parser could not
     * finish becomes a `pending` item so the AI can read the message itself.
     * Returns null when the message is not worth looking at at all.
     */
    static JSONObject candidate(String sender, String body, long receivedAt, String origin) {
        JSONObject parsed = parse(sender, body, receivedAt);
        if (parsed != null) {
            try {
                parsed.put("origin", origin);
            } catch (Exception ignored) {
                // The origin is diagnostic only.
            }
            return parsed;
        }

        if (!isAiCandidate(sender, body)) return null;

        String redactedText = redactForAi(body);
        if (redactedText.isEmpty()) return null;

        try {
            JSONObject item = new JSONObject();
            item.put("id", fingerprint(sender, body));
            item.put("amount", JSONObject.NULL);
            item.put("type", JSONObject.NULL);
            item.put("date", new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(receivedAt)));
            item.put("merchant", "");
            item.put("category", "Other");
            item.put("sender", sender == null ? "" : sender);
            item.put("source", sourceForSender(sender));
            item.put("receivedAt", receivedAt);
            item.put("settled", isSettled(body));
            item.put("status", "pending");
            item.put("reason", "Waiting for AI to read this alert.");
            item.put("text", redactedText);
            item.put("aiStatus", "pending");
            item.put("aiAttempts", 0);
            item.put("origin", origin);

            String referenceHash = extractReferenceHash(body);
            if (referenceHash != null) item.put("referenceHash", referenceHash);
            return item;
        } catch (Exception exception) {
            android.util.Log.e("SmsTransactionParser", "Could not queue bank SMS for AI analysis.", exception);
            return null;
        }
    }

    /**
     * Loose gate for messages worth an AI read. It must stay cheap and local:
     * personal texts and OTPs never leave the device.
     */
    static boolean isAiCandidate(String sender, String body) {
        if (body == null || body.trim().length() < 12) return false;
        if (OTP_PATTERN.matcher(body).find()) return false;
        if (sender != null && FINANCIAL_SENDER_PATTERN.matcher(sender).find()) return true;
        return DEBIT_PATTERN.matcher(body).find()
            || CREDIT_PATTERN.matcher(body).find()
            || OUTGOING_TRANSFER_PATTERN.matcher(body).find()
            || AMOUNT_PATTERN.matcher(body).find();
    }

    static JSONObject parse(String sender, String body, long receivedAt) {
        if (body == null || OTP_PATTERN.matcher(body).find()) return null;

        Matcher debitMatcher = DEBIT_PATTERN.matcher(body);
        Matcher creditMatcher = CREDIT_PATTERN.matcher(body);
        boolean hasDebit = debitMatcher.find();
        boolean hasCredit = creditMatcher.find();
        if (!hasDebit && !hasCredit) return null;

        Matcher amountMatcher = AMOUNT_PATTERN.matcher(body);
        Double amount = null;
        int amountCount = 0;
        while (amountMatcher.find()) {
            amountCount += 1;
            if (amount == null) {
                try {
                    amount = Double.parseDouble(amountMatcher.group(1).replace(",", ""));
                } catch (NumberFormatException ignored) {
                    return null;
                }
            }
        }

        String type = inferType(body);
        String merchant = extractMerchant(body);
        String category = inferCategory((merchant + " " + body).toLowerCase(Locale.ROOT));
        boolean recognizedSender = sender != null && FINANCIAL_SENDER_PATTERN.matcher(sender).find();
        boolean settled = isSettled(body);
        boolean clear = type != null && amount != null && amount > 0 && amountCount == 1
            && recognizedSender && settled;

        JSONObject result = new JSONObject();
        try {
            result.put("id", fingerprint(sender, body));
            result.put("amount", amount);
            result.put("type", type == null ? JSONObject.NULL : type);
            result.put("date", new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(receivedAt)));
            result.put("merchant", merchant);
            result.put("category", category == null ? "Other" : category);
            result.put("sender", sender == null ? "" : sender);
            result.put("source", sourceForSender(sender));
            result.put("receivedAt", receivedAt);
            result.put("settled", settled);
            String referenceHash = extractReferenceHash(body);
            if (referenceHash != null) result.put("referenceHash", referenceHash);
            result.put("status", clear ? "auto" : "review");
            result.put(
                "reason",
                clear
                    ? ""
                    : reviewReason(
                        type,
                        amount,
                        amountCount,
                        merchant,
                        recognizedSender,
                        settled
                    )
            );
            String redactedText = redactForAi(body);
            if (!redactedText.isEmpty()) {
                result.put("text", redactedText);
                result.put("aiStatus", "pending");
                result.put("aiAttempts", 0);
            }
        } catch (Exception exception) {
            android.util.Log.e("SmsTransactionParser", "Could not parse bank transaction SMS.", exception);
            return null;
        }
        return result;
    }

    /**
     * Locally redact a message before it can be sent for optional AI analysis.
     * OTP messages are dropped entirely; account digits, references, balances,
     * URLs and phone numbers are masked. The result is capped at 400 chars.
     */
    static String redactForAi(String body) {
        if (body == null) return "";
        if (OTP_PATTERN.matcher(body).find()) return "";

        String text = body.replaceAll("\\s+", " ").trim();
        text = BALANCE_TEXT_PATTERN.matcher(text).replaceAll("[balance]");
        text = ACCOUNT_TEXT_PATTERN.matcher(text).replaceAll("$1••••");
        text = LONG_DIGITS_TEXT_PATTERN.matcher(text).replaceAll("••••");
        text = REFERENCE_TEXT_PATTERN.matcher(text).replaceAll("[ref]");
        text = UPI_HANDLE_TEXT_PATTERN.matcher(text).replaceAll("$1@[upi]");
        text = URL_TEXT_PATTERN.matcher(text).replaceAll("[link]");
        text = PHONE_TEXT_PATTERN.matcher(text).replaceAll("[phone]");
        text = text.replaceAll("\\s+", " ").trim();

        return text.length() > MAX_AI_TEXT_LENGTH
            ? text.substring(0, MAX_AI_TEXT_LENGTH).trim()
            : text;
    }

    static String inferType(String body) {
        boolean hasDebit = DEBIT_PATTERN.matcher(body).find();
        boolean hasCredit = CREDIT_PATTERN.matcher(body).find();
        if (hasDebit && !hasCredit) return "expense";
        if (hasCredit && !hasDebit) return "income";
        if (!hasDebit || !hasCredit) return null;

        boolean hasOutgoingRecipient = CREDIT_TO_RECIPIENT_PATTERN.matcher(body).find();
        boolean isTransfer = OUTGOING_TRANSFER_PATTERN.matcher(body).find();
        boolean isReversal = REVERSAL_PATTERN.matcher(body).find();
        return hasOutgoingRecipient && isTransfer && !isReversal ? "expense" : null;
    }

    static String extractReferenceHash(String body) {
        Matcher matcher = REFERENCE_PATTERN.matcher(body);
        if (!matcher.find()) return null;
        try {
            return hash(matcher.group(1).toUpperCase(Locale.ROOT));
        } catch (Exception exception) {
            android.util.Log.e("SmsTransactionParser", "Could not hash transaction reference.", exception);
            return null;
        }
    }

    static String sourceForSender(String sender) {
        if (sender == null) return "other";
        if (PAYMENT_APP_SENDER_PATTERN.matcher(sender).find()) return "payment_app";
        if (BANK_SENDER_PATTERN.matcher(sender).find()) return "bank";
        return "other";
    }

    static boolean isSettled(String body) {
        return body != null && !UNSETTLED_PATTERN.matcher(body).find();
    }

    static String extractMerchant(String body) {
        Matcher recipientMatcher = TRANSFER_RECIPIENT_PATTERN.matcher(body);
        if (recipientMatcher.find()) {
            String rawRecipient = recipientMatcher.group(1);
            if (!isGenericAccountStart(rawRecipient)) {
                String recipient = cleanMerchant(rawRecipient);
                if (!recipient.isEmpty()) return recipient;
            }
        }

        Matcher merchantAtMatcher = MERCHANT_AT_PATTERN.matcher(body);
        if (merchantAtMatcher.find()) return cleanMerchant(merchantAtMatcher.group(1));

        Matcher merchantFromMatcher = MERCHANT_FROM_PATTERN.matcher(body);
        if (merchantFromMatcher.find()) {
            String rawMerchant = merchantFromMatcher.group(1);
            if (!isGenericAccountStart(rawMerchant)) return cleanMerchant(rawMerchant);
        }

        Matcher matcher = MERCHANT_PATTERN.matcher(body);
        while (matcher.find()) {
            String rawMerchant = matcher.group(1);
            if (isGenericAccountStart(rawMerchant)) continue;
            String merchant = cleanMerchant(rawMerchant);
            if (!merchant.isEmpty() && !isGenericAccount(merchant)) return merchant;
        }
        return "";
    }

    private static String cleanMerchant(String value) {
        Matcher endMatcher = MERCHANT_END_PATTERN.matcher(value);
        if (endMatcher.find()) value = value.substring(0, endMatcher.start());
        value = value
            .replaceAll("(?i)\\s+(?:via|at|to|from)$", "")
            .replaceAll("[*._-]+$", "")
            .trim();
        return value.length() > 48 ? value.substring(0, 48).trim() : value;
    }

    private static boolean isGenericAccount(String value) {
        return value.matches("(?i)(?:your\\s+)?(?:account|a/c|acct)");
    }

    private static boolean isGenericAccountStart(String value) {
        return value.matches("(?i)(?:your\\s+)?(?:account|a/c|acct)\\b.*");
    }

    private static String inferCategory(String text) {
        if (containsAny(text, "restaurant", "cafe", "food", "swiggy", "zomato", "dominos", "bakery")) {
            return "Food";
        }
        if (containsAny(text, "uber", "ola", "petrol", "fuel", "metro", "irctc", "flight", "taxi")) {
            return "Travel";
        }
        if (containsAny(text, "electricity", "broadband", "recharge", "water bill", "gas bill", "utility")) {
            return "Bills";
        }
        if (containsAny(text, "amazon", "flipkart", "myntra", "shopping", "retail")) {
            return "Shopping";
        }
        return null;
    }

    private static boolean containsAny(String text, String... words) {
        for (String word : words) {
            if (text.contains(word)) return true;
        }
        return false;
    }

    private static String reviewReason(
        String type,
        Double amount,
        int amountCount,
        String merchant,
        boolean recognizedSender,
        boolean settled
    ) {
        if (!settled) return "This alert says the payment failed or is still pending. Check its final status.";
        if (type == null) return "Could not determine whether this was money in or out.";
        if (amount == null || amountCount != 1) return "Could not confidently identify one transaction amount.";
        if (amount <= 0) return "The transaction amount must be greater than zero.";
        if (!recognizedSender) return "Please verify that this alert came from your bank or payment provider.";
        if (merchant.isEmpty()) return "Could not identify the merchant or transaction description.";
        return "";
    }

    private static String fingerprint(String sender, String body) throws Exception {
        String normalized = ((sender == null ? "" : sender) + "\n"
            + body.replaceAll("\\s+", " ").trim().toLowerCase(Locale.ROOT));
        return hash(normalized);
    }

    private static String hash(String value) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256")
            .digest(value.getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder(digest.length * 2);
        for (byte digestByte : digest) {
            hex.append(String.format(Locale.ROOT, "%02x", digestByte));
        }
        return hex.toString();
    }
}
