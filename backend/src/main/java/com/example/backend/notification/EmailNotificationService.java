package com.example.backend.notification;

import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;

import java.util.Locale;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailNotificationService {
    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);

    private final ObjectProvider<JavaMailSender> senderProvider;
    private final MailMode mode;
    private final MailRecipientPolicy policy;
    private final String from;

    public EmailNotificationService(
            ObjectProvider<JavaMailSender> senderProvider,
            @Value("${app.mail.mode:MOCK}") String mode,
            @Value("${app.mail.test-to:}") String testTo,
            @Value("${app.mail.live-enabled:false}") boolean liveEnabled,
            @Value("${app.mail.live-allowlist:}") String allowlist,
            @Value("${app.mail.from:}") String from) {
        this.senderProvider = senderProvider;
        this.mode = MailMode.valueOf(mode.strip().toUpperCase(Locale.ROOT));
        this.policy = new MailRecipientPolicy(this.mode, testTo, liveEnabled, allowlist);
        this.from = from;
    }

    public void sendSecurityNotification(String recipient, String subject, String plain, String html) {
        if (mode == MailMode.MOCK) {
            log.info("[MAIL MOCK] {} — simulated only, no email sent", subject);
            return;
        }

        Optional<String> destination = policy.resolve(recipient);
        if (destination.isEmpty()) {
            log.warn("[MAIL {}] {} — skipped by recipient safety policy", mode, subject);
            return;
        }

        try {
            JavaMailSender sender = senderProvider.getIfAvailable();
            if (sender == null) throw new IllegalStateException("SMTP sender unavailable");

            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(singleAddress(from), "PlaySlot");
            helper.setTo(singleAddress(destination.orElseThrow()));
            helper.setSubject(mode == MailMode.TEST ? "[PlaySlot TEST] " + subject : subject);
            helper.setText(plain, html);
            sender.send(message);

            // SMTP acceptance is not proof of inbox delivery.
            log.info("[MAIL {}] {} — accepted by SMTP server", mode, subject);
        } catch (Exception exception) {
            // Avoid logging SMTP auth details, recipient addresses, or message bodies.
            // Password changes are already committed before this method runs.
            log.warn("[MAIL {}] {} — send failed ({})", mode, subject,
                    exception.getClass().getSimpleName());
        }
    }

    private static String singleAddress(String value) throws Exception {
        if (value == null || value.isBlank() || value.contains("\r") || value.contains("\n")) {
            throw new IllegalArgumentException("A single valid email address is required");
        }
        InternetAddress[] parsed = InternetAddress.parse(value, true);
        if (parsed.length != 1 || parsed[0].isGroup() || parsed[0].getPersonal() != null) {
            throw new IllegalArgumentException("Only one plain email address is allowed");
        }
        parsed[0].validate();
        return parsed[0].getAddress();
    }
}
