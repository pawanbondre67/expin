package space.pawann.expin;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class BankSmsDuplicateMatcherTest {
    private static final long RECEIVED_AT = 1_800_000_000_000L;

    @Test
    public void matchesBankAndAppBySameReferenceWithinTwoDays() {
        assertEquals(
            "reference",
            match("bank", "payment_app", RECEIVED_AT + 24 * 60 * 60 * 1000L,
                "hash-a", "Coffee House", "hash-a", "Coffee House")
        );
    }

    @Test
    public void matchesByDetailsOnlyWhenDirectionAmountMerchantAndTimeAgree() {
        assertEquals(
            "details",
            match("bank", "payment_app", RECEIVED_AT + 3 * 60 * 1000L,
                "", "Coffee House", "", "Coffee House Pvt Ltd")
        );
    }

    @Test
    public void doesNotMatchOnAmountAndTimeAlone() {
        assertNull(
            match("bank", "payment_app", RECEIVED_AT + 3 * 60 * 1000L,
                "", "Coffee House", "", "Different Shop")
        );
    }

    @Test
    public void doesNotMatchSameSourceOrDifferentTransactionType() {
        assertNull(
            BankSmsDuplicateMatcher.match(
                "bank", "expense", 500, RECEIVED_AT, "ref", "Shop",
                "bank", "expense", 500, RECEIVED_AT + 1000, "ref", "Shop"
            )
        );
        assertNull(
            BankSmsDuplicateMatcher.match(
                "bank", "income", 500, RECEIVED_AT, "ref", "Shop",
                "payment_app", "expense", 500, RECEIVED_AT + 1000, "ref", "Shop"
            )
        );
    }

    @Test
    public void doesNotMatchWhenAmountsDifferOrReferenceIsTooOld() {
        assertNull(
            BankSmsDuplicateMatcher.match(
                "bank", "expense", 500, RECEIVED_AT, "ref", "Shop",
                "payment_app", "expense", 501, RECEIVED_AT + 1000, "ref", "Shop"
            )
        );
        assertNull(
            match("bank", "payment_app", RECEIVED_AT + 49 * 60 * 60 * 1000L,
                "hash-a", "Coffee House", "hash-a", "Coffee House")
        );
    }

    private static String match(
        String firstSource,
        String secondSource,
        long secondReceivedAt,
        String firstReference,
        String firstMerchant,
        String secondReference,
        String secondMerchant
    ) {
        return BankSmsDuplicateMatcher.match(
            firstSource,
            "expense",
            500,
            RECEIVED_AT,
            firstReference,
            firstMerchant,
            secondSource,
            "expense",
            500,
            secondReceivedAt,
            secondReference,
            secondMerchant
        );
    }
}
