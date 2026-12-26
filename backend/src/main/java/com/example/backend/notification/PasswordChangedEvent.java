package com.example.backend.notification;

import java.time.Instant;

/** Contains no raw password, hash, JWT, or reset token. */
public record PasswordChangedEvent(String recipientEmail, Instant changedAt) {
    @Override
    public String toString() {
        return "PasswordChangedEvent[recipient=REDACTED]";
    }
}
