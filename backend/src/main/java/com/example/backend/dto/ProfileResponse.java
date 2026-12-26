package com.example.backend.dto;

import com.example.backend.enums.Role;

// Never expose the User entity or its password hash.
public record ProfileResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        Role role,
        boolean enabled,
        boolean approved) {
}
