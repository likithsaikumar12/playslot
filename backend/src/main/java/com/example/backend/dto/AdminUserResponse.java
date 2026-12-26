package com.example.backend.dto;

import com.example.backend.enums.Role;

public record AdminUserResponse(
    Long id,
    String fullName,
    String email,
    String phone,
    Role role,
    boolean enabled,
    boolean approved
) {}