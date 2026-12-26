package com.example.backend.security;

import com.example.backend.entity.User;
import com.example.backend.enums.Role;
import com.example.backend.repository.UserRepository;

import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

public class JwtAuthenticationFilter
        extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            UserRepository userRepository) {

        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        // Check whether JWT is present
        if (authHeader == null
                || !authHeader.startsWith("Bearer ")) {

            filterChain.doFilter(request, response);
            return;
        }

        // Remove Bearer prefix
        String token = authHeader.substring(7);

        String email;

        try {
            email = jwtService.extractEmail(token);
        } catch (JwtException | IllegalArgumentException ex) {

            SecurityContextHolder.clearContext();

            response.sendError(
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "Invalid or expired token");

            return;
        }

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        // Check account status
        if (user == null || !user.isEnabled()) {

            response.sendError(
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "Invalid or disabled account");

            return;
        }

        String authority = "ROLE_" + user.getRole().name();

        // Pending owners cannot access owner features
        if (user.getRole() == Role.OWNER
                && !user.isApproved()) {

            authority = "ROLE_PENDING_OWNER";
        }

        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                user.getEmail(),
                null,
                List.of(
                        new SimpleGrantedAuthority(authority)));
        if (!user.isEnabled()) {
            SecurityContextHolder.clearContext();

            response.setStatus(
                    HttpServletResponse.SC_FORBIDDEN);

            return;
        }
        if (user.getRole() == Role.OWNER
                && !user.isApproved()
                && (request.getServletPath().equals("/api/owner")
                        || request.getServletPath().startsWith("/api/owner/"))) {

            SecurityContextHolder.clearContext();

            response.setStatus(
                    HttpServletResponse.SC_FORBIDDEN);

            return;
        }

        SecurityContextHolder.getContext()
                .setAuthentication(authentication);

        filterChain.doFilter(request, response);
    }
}