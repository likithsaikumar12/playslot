package com.example.backend.service;

import com.example.backend.dto.ProfileResponse;
import com.example.backend.dto.UpdateProfileRequest;
import com.example.backend.entity.User;
import com.example.backend.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProfileService {

    private final UserRepository userRepository;

    public ProfileService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public ProfileResponse getProfile(String email) {
        return toResponse(requireEnabledUser(email));
    }

    @Transactional
    public ProfileResponse updateProfile(String email, UpdateProfileRequest request) {
        // Only these two editable columns and the timestamp can change.
        // The email comes from the authenticated principal, not the request body.
        int updated = userRepository.updateOwnProfile(
                email, request.getFullName(), request.getPhone(), LocalDateTime.now());

        User savedUser = requireEnabledUser(email);

        // Some databases return zero for an update that leaves values unchanged.
        if (updated == 0 && (!Objects.equals(savedUser.getFullName(), request.getFullName())
                || !Objects.equals(savedUser.getPhone(), request.getPhone()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Profile could not be updated. Please try again.");
        }

        return toResponse(savedUser);
    }

    private User requireEnabledUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found"));

        if (!user.isEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Your account has been disabled");
        }
        return user;
    }

    private ProfileResponse toResponse(User user) {
        return new ProfileResponse(
                user.getId(), user.getFullName(), user.getEmail(), user.getPhone(),
                user.getRole(), user.isEnabled(), user.isApproved());
    }
}
