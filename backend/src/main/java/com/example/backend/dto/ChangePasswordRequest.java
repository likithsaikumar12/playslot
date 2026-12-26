package com.example.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
        @NotBlank(message = "Current password is required")
        @Size(max = 72, message = "Current password is too long")
        String currentPassword,

        @NotBlank(message = "New password is required")
        @Size(min = 8, max = 72, message = "New password must contain 8 to 72 characters")
        String newPassword,

        @NotBlank(message = "Confirm your new password")
        @Size(max = 72, message = "Confirmation is too long")
        String confirmPassword) {

    // Avoid printing credential values if the request object is logged accidentally.
    @Override
    public String toString() {
        return "ChangePasswordRequest[REDACTED]";
    }
}
