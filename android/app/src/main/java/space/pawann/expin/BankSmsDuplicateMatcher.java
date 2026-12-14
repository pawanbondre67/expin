package space.pawann.expin;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

final class BankSmsDuplicateMatcher {
    private static final long DETAILS_MATCH_WINDOW_MS = 10 * 60 * 1000L;
    private static final long REFERENCE_MATCH_WINDOW_MS = 48 * 60 * 60 * 1000L;

    private BankSmsDuplicateMatcher() {}

    static String match(
        String firstSource,
        String firstType,
        double firstAmount,
        long firstReceivedAt,
        String firstReferenceHash,
        String firstMerchant,
        String secondSource,
        String secondType,
        double secondAmount,
        long secondReceivedAt,
        String secondReferenceHash,
        String secondMerchant
    ) {
        if (!isKnownSource(firstSource) || !isKnownSource(secondSource)
            || firstSource.equals(secondSource)
            || firstReceivedAt <= 0 || secondReceivedAt <= 0
            || firstType == null || !firstType.equals(secondType)
            || firstAmount <= 0 || Math.abs(firstAmount - secondAmount) >= 0.01) {
            return null;
        }

        long elapsed = Math.abs(firstReceivedAt - secondReceivedAt);
        if (hasSameReference(firstReferenceHash, secondReferenceHash)
            && elapsed <= REFERENCE_MATCH_WINDOW_MS) {
            return "reference";
        }
        if (elapsed <= DETAILS_MATCH_WINDOW_MS
            && hasMatchingDetails(firstMerchant, secondMerchant)) {
            return "details";
        }
        return null;
    }

    private static boolean isKnownSource(String source) {
        return "bank".equals(source) || "payment_app".equals(source);
    }

    private static boolean hasSameReference(String first, String second) {
        return first != null && !first.isEmpty() && first.equals(second);
    }

    private static boolean hasMatchingDetails(String first, String second) {
        Set<String> firstTokens = merchantTokens(first);
        firstTokens.retainAll(merchantTokens(second));
        return !firstTokens.isEmpty();
    }

    private static Set<String> merchantTokens(String value) {
        Set<String> tokens = new HashSet<>();
        if (value == null) return tokens;
        for (String token : value.toLowerCase(Locale.ROOT).split("[^a-z0-9]+")) {
            if (token.length() >= 3 && !token.matches("\\d+")
                && !token.matches(
                    "(?i)(upi|payment|transfer|transaction|merchant|store|limited|ltd|private|pvt|india)"
                )) {
                tokens.add(token);
            }
        }
        return tokens;
    }
}
