package com.example.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.converter.HttpMessageNotReadableException;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    // Handle validation errors
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(
            MethodArgumentNotValidException ex) {

        Map<String, String> errors = new LinkedHashMap<>();

        ex.getBindingResult()
            .getFieldErrors()
            .forEach(error -> errors.putIfAbsent(
                error.getField(),
                error.getDefaultMessage()
            ));

        String message = errors.values()
                .stream()
                .findFirst()
                .orElse("Please check your input");

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("status", 400);
        response.put("message", message);
        response.put("errors", errors);

        return ResponseEntity.badRequest().body(response);
    }

    // Handle business logic errors
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleStatusException(
            ResponseStatusException ex) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("status", ex.getStatusCode().value());

        response.put("message",
                ex.getReason() != null
                ? ex.getReason()
                : "Unable to complete your request");

        return ResponseEntity
                .status(ex.getStatusCode())
                .body(response);
    }

    // Handle invalid JSON or enum values
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleInvalidRequest(
            HttpMessageNotReadableException ex) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("status", 400);
        response.put("message",
                "Invalid request. Please check your entered details.");

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(response);
    }
}