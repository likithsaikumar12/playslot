package com.example.backend.service;

import com.example.backend.dto.AdminUserResponse;
import com.example.backend.entity.User;
import com.example.backend.enums.Role;
import com.example.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AdminService {

    private final UserRepository userRepository;

    public AdminService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // Get all users
    public List<AdminUserResponse> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get user by ID
    public AdminUserResponse getUserById(Long id) {
        return mapToResponse(findUser(id));
    }

    // Get users by role
    public List<AdminUserResponse> getUsersByRole(Role role) {
        return userRepository.findByRole(role)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Block user
    public AdminUserResponse blockUser(Long id) {

        User user = findUser(id);

        if (user.getRole() == Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Admin accounts cannot be blocked");
        }

        user.setEnabled(false);

        return mapToResponse(userRepository.save(user));
    }

    // Unblock user
    public AdminUserResponse unblockUser(Long id) {

        User user = findUser(id);

        user.setEnabled(true);

        return mapToResponse(userRepository.save(user));
    }

    // Find user or return 404
    private User findUser(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));
    }

    // Convert entity into DTO
    private AdminUserResponse mapToResponse(User user) {

        return new AdminUserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.isEnabled(),
                user.isApproved());
    }

    public List<AdminUserResponse> getPendingOwners() {

        return userRepository
                .findByRoleAndApproved(Role.OWNER, false)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public AdminUserResponse approveOwner(Long id) {

        User user = findUser(id);

        if (user.getRole() != Role.OWNER) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "User is not a business owner");
        }

        user.setApproved(true);

        return mapToResponse(userRepository.save(user));
    }

    public AdminUserResponse revokeOwner(Long id) {

        User user = findUser(id);

        if (user.getRole() != Role.OWNER) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "User is not a business owner");
        }

        user.setApproved(false);

        return mapToResponse(userRepository.save(user));
    }
}