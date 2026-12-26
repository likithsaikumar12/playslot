package com.example.backend.dto;

public record AccountPreferencesResponse(
        boolean activityEmails,
        boolean productUpdates) {
}
