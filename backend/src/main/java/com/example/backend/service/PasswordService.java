package com.example.backend.service;

import com.example.backend.dto.ChangePasswordRequest;
import com.example.backend.entity.User;
import com.example.backend.notification.PasswordChangedEvent;
import com.example.backend.repository.UserRepository;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PasswordService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ApplicationEventPublisher events;

    public PasswordService(UserRepository userRepository, PasswordEncoder passwordEncoder,
            ApplicationEventPublisher events) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.events = events;
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found"));

        if (!user.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account has been disabled");
        }

        String current = request.currentPassword();
        String next = request.newPassword();

        // BCrypt's limit is in UTF-8 bytes. Passwords must not be trimmed.
        if (current.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is too long");
        }
        if (next.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must not exceed 72 UTF-8 bytes");
        }
        if (!next.equals(request.confirmPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New passwords do not match");
        }

        String oldHash = user.getPassword();
        if (!passwordEncoder.matches(current, oldHash)) {
            // A wrong current password does not mean the JWT has expired.
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        if (passwordEncoder.matches(next, oldHash)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a password different from your current password");
        }

        String newHash = passwordEncoder.encode(next);
        int updated = userRepository.updateOwnPassword(
                user.getId(), oldHash, newHash, LocalDateTime.now());

        if (updated != 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Account credentials changed during this request. Please sign in and try again.");
        }

        // Listener sends only after the database transaction commits.
        events.publishEvent(new PasswordChangedEvent(user.getEmail(), Instant.now()));
    }
}
