package com.example.backend.notification;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/** Fail closed: MOCK never sends and LIVE requires explicit, manually reviewed recipients. */
public final class MailRecipientPolicy {

    private final MailMode mode;
    private final String testTo;
    private final boolean liveEnabled;
    private final Set<String> liveAllowlist;

    public MailRecipientPolicy(MailMode mode, String testTo, boolean liveEnabled, String allowlist) {
        this.mode = mode;
        this.testTo = testTo == null ? "" : testTo.strip();
        this.liveEnabled = liveEnabled;
        this.liveAllowlist = Arrays.stream((allowlist == null ? "" : allowlist).split(","))
                .map(MailRecipientPolicy::normalize)
                .filter(value -> !value.isBlank())
                .collect(Collectors.toUnmodifiableSet());
    }

    public Optional<String> resolve(String intendedRecipient) {
        return switch (mode) {
            case MOCK -> Optional.empty();
            case TEST -> testTo.isBlank() ? Optional.empty() : Optional.of(testTo);
            case LIVE -> liveEnabled && liveAllowlist.contains(normalize(intendedRecipient))
                    ? Optional.of(intendedRecipient.strip()) : Optional.empty();
        };
    }

    private static String normalize(String value) {
        return value == null ? "" : value.strip().toLowerCase(Locale.ROOT);
    }
}
