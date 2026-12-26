package com.example.backend.config;

import com.example.backend.entity.User;
import com.example.backend.enums.Role;
import com.example.backend.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.name}")
    private String adminName;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Value("${app.admin.phone}")
    private String adminPhone;

    public AdminInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {

        if (adminEmail.isBlank()
                || adminPassword.isBlank()
                || adminPhone.isBlank()) {

            System.out.println(
                "Admin setup skipped: credentials missing."
            );
            return;
        }

        if (userRepository.existsByEmail(adminEmail)) {
            System.out.println(
                "Admin email already exists. Setup skipped."
            );
            return;
        }

        User admin = new User();

        admin.setFullName(adminName);
        admin.setEmail(adminEmail);
        admin.setPhone(adminPhone);

        admin.setPassword(
            passwordEncoder.encode(adminPassword)
        );

        admin.setRole(Role.ADMIN);
        admin.setEnabled(true);
        admin.setApproved(true);

        userRepository.save(admin);

        System.out.println(
            "Admin account created successfully."
        );
    }
}