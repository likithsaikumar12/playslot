package com.example.backend.dto;

import com.example.backend.enums.Role;

public class AuthResponse {

    private String message;
    private Long id;
    private String fullName;
    private String email;
    private Role role;
    private boolean approved;
    private boolean enabled;

    public AuthResponse(
            String message,
            Long id,
            String fullName,
            String email,
            Role role,
            boolean approved,
            boolean enabled) {

        this.message = message;
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.approved = approved;
        this.enabled = enabled;
    }

    public String getMessage() {
        return message;
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public Role getRole() {
        return role;
    }

    public boolean isApproved() {
        return approved;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }
}