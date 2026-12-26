package com.example.backend.notification;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class SecurityNotificationListener {

    private final EmailNotificationService mail;
    private static final DateTimeFormatter DATE = DateTimeFormatter
            .ofPattern("dd MMM yyyy, hh:mm a z", Locale.ENGLISH)
            .withZone(ZoneId.of("Asia/Kolkata"));

    public SecurityNotificationListener(EmailNotificationService mail) {
        this.mail = mail;
    }

    // No email if the password transaction fails or rolls back.
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void passwordChanged(PasswordChangedEvent event) {
        String when = DATE.format(event.changedAt());
        String plain = "Hello,\n\nYour PlaySlot account password has been changed.\n"
                + "Time: " + when + "\n\nIf you did not make this change, contact the PlaySlot administrator immediately.\n"
                + "Never share your password.\n\nPlaySlot Security";

        // Only a formatted time is interpolated. No account addresses or credentials appear in the body.
        String html = """
                <!doctype html><html><body style="margin:0;background:#f3f7f4;font-family:Arial,sans-serif;color:#172c26">
                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background:#f3f7f4;padding:28px 10px">
                <tr><td align="center">
                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #dce6df;border-radius:16px">
                <tr><td style="padding:24px;background:#126b4b;color:#fff;border-radius:16px 16px 0 0;font-size:24px;font-weight:bold">PlaySlot</td></tr>
                <tr><td style="padding:28px;line-height:1.6">
                <h1 style="font-size:24px;line-height:1.3;margin:0 0 16px">Password changed</h1>
                <p>Hello,</p><p>Your PlaySlot account password has been changed.</p>
                <p style="background:#edf5ef;padding:14px;border-radius:8px"><strong>Time:</strong> %s</p>
                <p>If you did not make this change, contact the PlaySlot administrator immediately.</p>
                <p style="color:#5d6e65;font-size:14px">Never share your password. PlaySlot will never ask for your password by email.</p>
                </td></tr>
                <tr><td style="padding:18px 28px;border-top:1px solid #dce6df;color:#5d6e65;font-size:13px">PlaySlot Security</td></tr>
                </table></td></tr></table></body></html>
                """.formatted(when);

        mail.sendSecurityNotification(event.recipientEmail(), "Your PlaySlot password was changed", plain, html);
    }
}
