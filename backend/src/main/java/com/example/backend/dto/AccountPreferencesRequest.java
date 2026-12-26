package com.example.backend.dto;

import jakarta.validation.constraints.NotNull;

public record AccountPreferencesRequest(
        @NotNull(message = "Choose a value for activity emails")
        Boolean activityEmails,
        @NotNull(message = "Choose a value for product updates")
        Boolean productUpdates) {
}
