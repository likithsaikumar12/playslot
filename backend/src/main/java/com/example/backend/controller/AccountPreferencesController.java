package com.example.backend.controller;

import com.example.backend.dto.AccountPreferencesRequest;
import com.example.backend.dto.AccountPreferencesResponse;
import com.example.backend.service.AccountPreferencesService;

import jakarta.validation.Valid;
import java.security.Principal;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/account/preferences")
public class AccountPreferencesController {

    private final AccountPreferencesService service;

    public AccountPreferencesController(AccountPreferencesService service) {
        this.service = service;
    }

    @GetMapping
    public AccountPreferencesResponse get(Principal principal) {
        return service.getOwnPreferences(requireEmail(principal));
    }

    @PutMapping
    public AccountPreferencesResponse update(
            Principal principal, @Valid @RequestBody AccountPreferencesRequest request) {
        return service.updateOwnPreferences(requireEmail(principal), request);
    }

    private String requireEmail(Principal principal) {
        if (principal == null || principal.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in again");
        }
        return principal.getName();
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> validation(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getDefaultMessage())
                .filter(java.util.Objects::nonNull)
                .findFirst().orElse("Choose a value for both preferences");
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> status(ResponseStatusException exception) {
        String message = exception.getReason() == null ? "Unable to access settings" : exception.getReason();
        return ResponseEntity.status(exception.getStatusCode()).body(Map.of("message", message));
    }
}
