package space.pawann.expin;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class SmsTransactionParserTest {
    @Test
    public void recognizesOutgoingBoiUpiTransfer() {
        String body = "Rs.1.00 debited A/cXX2587 and credited to SHRUTI VIJU BONDRE "
            + "via UPI Ref No 634860715273 on 14Dec26. Call 18001031906, "
            + "if not done by you. -BOI";

        assertEquals("expense", SmsTransactionParser.inferType(body));
        assertEquals("SHRUTI VIJU BONDRE", SmsTransactionParser.extractMerchant(body));
    }

    @Test
    public void hashesReferenceWithoutExposingRawReference() {
        String bankMessage = "Rs.500 debited via UPI Ref No 634860715273";
        String appMessage = "Payment of Rs.500 completed. UPI reference: 634860715273";
        String bankMessageWithPunctuation = "UPI Ref. No. 634860715273 transaction";

        assertEquals(
            SmsTransactionParser.extractReferenceHash(bankMessage),
            SmsTransactionParser.extractReferenceHash(appMessage)
        );
        assertEquals(
            SmsTransactionParser.extractReferenceHash(bankMessage),
            SmsTransactionParser.extractReferenceHash(bankMessageWithPunctuation)
        );
        assertEquals("bank", SmsTransactionParser.sourceForSender("SBIINB"));
        assertEquals("payment_app", SmsTransactionParser.sourceForSender("PHONEPE"));
    }

    @Test
    public void recognizesSbiDebitedToVpaTransfer() {
        String body = "Rs.500 debited from your account and credited to ABC STORES via VPA "
            + "abc@upi UPI transaction";

        assertEquals("expense", SmsTransactionParser.inferType(body));
        assertEquals("ABC STORES", SmsTransactionParser.extractMerchant(body));
    }

    @Test
    public void recognizesSbiImpsTransfer() {
        String body = "INR 500.00 transferred to RAHUL via IMPS Ref 12345";

        assertEquals("expense", SmsTransactionParser.inferType(body));
    }

    @Test
    public void leavesUnclearCreditAndDebitForReview() {
        String body = "Rs.100 debited and credited to account at SHOP";

        assertNull(SmsTransactionParser.inferType(body));
    }

    @Test
    public void recognizesIncomingCredit() {
        assertEquals("income", SmsTransactionParser.inferType("Rs.100 credited to your account"));
    }

    @Test
    public void doesNotMistakeYourAccountForTransferRecipient() {
        String body = "Rs.100 credited to your account from ACME PAYROLL";

        assertEquals("ACME PAYROLL", SmsTransactionParser.extractMerchant(body));
    }

    @Test
    public void extractsCardMerchantBeforeReferenceDetails() {
        String body = "Rs.100 spent at COFFEE HOUSE on your card. Ref 1234";

        assertEquals("COFFEE HOUSE", SmsTransactionParser.extractMerchant(body));
    }

    @Test
    public void recognizesCardPurchaseAsExpense() {
        assertEquals("expense", SmsTransactionParser.inferType("Rs.100 spent on your card"));
    }

    @Test
    public void doesNotAutoImportFailedOrPendingTransfers() {
        String failedBody = "Rs.500 debited via UPI to COFFEE HOUSE, but transaction failed";
        String pendingBody = "Rs.500 debited via UPI to COFFEE HOUSE. Status pending";

        assertEquals("expense", SmsTransactionParser.inferType(failedBody));
        assertEquals("expense", SmsTransactionParser.inferType(pendingBody));
        org.junit.Assert.assertFalse(SmsTransactionParser.isSettled(failedBody));
        org.junit.Assert.assertFalse(SmsTransactionParser.isSettled(pendingBody));
    }
}
