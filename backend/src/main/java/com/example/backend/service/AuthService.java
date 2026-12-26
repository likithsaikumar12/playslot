package com.example.backend.service;

import com.example.backend.dto.RegisterRequest;
import com.example.backend.dto.AuthResponse;
import com.example.backend.entity.User;
import com.example.backend.enums.Role;
import com.example.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.Locale;
import java.nio.charset.StandardCharsets;

import com.example.backend.dto.LoginRequest;
import com.example.backend.dto.LoginResponse;
import com.example.backend.security.JwtService;

@Service
public class AuthService {

        private final UserRepository userRepository;
        private final PasswordEncoder passwordEncoder;
        private final JwtService jwtService;

        public AuthService(
                        UserRepository userRepository,
                        PasswordEncoder passwordEncoder,
                        JwtService jwtService) {

                this.userRepository = userRepository;
                this.passwordEncoder = passwordEncoder;
                this.jwtService = jwtService;
        }

        public AuthResponse register(RegisterRequest request) {

                // Normalize email
                String email = request.getEmail()
                                .trim()
                                .toLowerCase(Locale.ROOT);

                // Prevent public admin registration
                if (request.getRole() != Role.PLAYER
                                && request.getRole() != Role.OWNER) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Invalid registration role");
                }

                // Check duplicate email
                if (userRepository.existsByEmail(email)) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Email already registered");
                }

                // BCrypt supports passwords up to 72 bytes
                if (request.getPassword()
                                .getBytes(StandardCharsets.UTF_8).length > 72) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Password exceeds 72 bytes");
                }

                // Create new user object
                User user = new User();

                user.setFullName(request.getFullName().trim());
                user.setEmail(email);
                user.setPhone(request.getPhone());

                // Hash password
                user.setPassword(
                                passwordEncoder.encode(request.getPassword()));

                user.setRole(request.getRole());
                user.setEnabled(true);

                // Players are automatically approved
                user.setApproved(
                                request.getRole() == Role.PLAYER);

                if (user.getRole() != Role.PLAYER &&
                                user.getRole() != Role.OWNER) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Invalid registration role");
                }

                user.setEnabled(true);
                user.setApproved(user.getRole() == Role.PLAYER);

                // Save user into database
                User savedUser;

                try {
                        savedUser = userRepository.saveAndFlush(user);
                } catch (DataIntegrityViolationException ex) {

                        if (userRepository.existsByEmail(email)) {
                                throw new ResponseStatusException(
                                                HttpStatus.CONFLICT,
                                                "Email already registered");
                        }

                        throw ex;
                }

                String message;

                if (savedUser.getRole() == Role.OWNER) {
                        message = "Registration successful. Awaiting admin approval.";
                } else {
                        message = "Registration successful";
                }

                // Return safe response
                return new AuthResponse(
                                message,
                                savedUser.getId(),
                                savedUser.getFullName(),
                                savedUser.getEmail(),
                                savedUser.getRole(),
                                savedUser.isApproved(),
                                savedUser.isEnabled());
        }

        public LoginResponse login(LoginRequest request) {

                String email = request.getEmail()
                                .trim()
                                .toLowerCase(Locale.ROOT);

                // Find user by email
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.UNAUTHORIZED,
                                                "Invalid email or password"));

                // Verify password
                if (request.getPassword()
                                .getBytes(StandardCharsets.UTF_8).length > 72
                                || !passwordEncoder.matches(
                                                request.getPassword(),
                                                user.getPassword())) {

                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Invalid email or password");
                }

                // Check account status
                if (!user.isEnabled()) {

                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Your account has been blocked");
                }

                // Generate JWT
                String token = jwtService.generateToken(
                                user.getEmail());

                String message = "Login successful";

                if (user.getRole() == Role.OWNER
                                && !user.isApproved()) {

                        message = "Login successful. Awaiting admin approval.";
                }

                return new LoginResponse(
                                message,
                                token,
                                user.getId(),
                                user.getFullName(),
                                user.getEmail(),
                                user.getRole(),
                                user.isApproved());
        }

        public AuthResponse getProfile(String email) {

                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "User not found"));

                return new AuthResponse(
                                "Profile retrieved successfully",
                                user.getId(),
                                user.getFullName(),
                                user.getEmail(),
                                user.getRole(),
                                user.isApproved(),
                                user.isEnabled());
        }
}