package com.example.backend.dto;

import com.example.backend.enums.Role;

public class LoginResponse {

    private String message;
    private String token;
    private String tokenType = "Bearer";
    private Long id;
    private String fullName;
    private String email;
    private Role role;
    private boolean approved;

    public LoginResponse(
            String message,
            String token,
            Long id,
            String fullName,
            String email,
            Role role,
            boolean approved) {

        this.message = message;
        this.token = token;
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.approved = approved;
    }

    public String getMessage() {
        return message;
    }

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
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
}