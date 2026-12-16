package space.pawann.expin;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.provider.Telephony;
import android.telephony.SmsMessage;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONObject;
import org.json.JSONException;

public class BankSmsReceiver extends BroadcastReceiver {
    private static final String REVIEW_CHANNEL = "bank_sms_review";
    private static final int REVIEW_NOTIFICATION_ID = 4127;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())
            || !BankSmsStore.isEnabled(context)) return;

        Bundle extras = intent.getExtras();
        if (extras == null) return;
        Object[] pdus = (Object[]) extras.get("pdus");
        if (pdus == null || pdus.length == 0) return;

        String format = extras.getString("format");
        StringBuilder body = new StringBuilder();
        String sender = null;
        long receivedAt = 0;
        for (Object pdu : pdus) {
            if (!(pdu instanceof byte[])) continue;
            SmsMessage message = format == null
                ? SmsMessage.createFromPdu((byte[]) pdu)
                : SmsMessage.createFromPdu((byte[]) pdu, format);
            if (message == null) continue;
            if (sender == null) sender = message.getOriginatingAddress();
            body.append(message.getMessageBody());
            receivedAt = Math.max(receivedAt, message.getTimestampMillis());
        }
        if (body.length() == 0) return;

        if (receivedAt == 0) receivedAt = System.currentTimeMillis();
        JSONObject parsed = SmsTransactionParser.candidate(sender, body.toString(), receivedAt, "receiver");
        if (parsed == null) return;
        try {
            if (BankSmsStore.add(context, parsed) && "review".equals(parsed.optString("status"))) {
                showReviewNotification(context);
            }
        } catch (JSONException exception) {
            android.util.Log.e("BankSmsReceiver", "Could not store parsed bank transaction.", exception);
        }
    }

    private void showReviewNotification(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                REVIEW_CHANNEL,
                "Bank transaction review",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }

        Intent openApp = new Intent(context, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            REVIEW_NOTIFICATION_ID,
            openApp,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        NotificationCompat.Builder notification = new NotificationCompat.Builder(context, REVIEW_CHANNEL)
            .setSmallIcon(context.getApplicationInfo().icon)
            .setContentTitle("Expin needs a transaction review")
            .setContentText("A bank alert needs confirmation before it is added.")
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE);

        try {
            NotificationManagerCompat.from(context).notify(REVIEW_NOTIFICATION_ID, notification.build());
        } catch (SecurityException ignored) {
            // Android 13+ can deny notification permission while SMS capture remains enabled.
        }
    }
}
