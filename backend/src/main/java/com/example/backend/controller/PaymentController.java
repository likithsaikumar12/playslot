package com.example.backend.controller;

import com.example.backend.dto.PaymentRequest;
import com.example.backend.dto.PaymentResponse;
import com.example.backend.service.PaymentService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(
            PaymentService paymentService) {

        this.paymentService = paymentService;
    }

    @PostMapping("/player/payments")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse processPayment(
            @Valid @RequestBody PaymentRequest request,
            Principal principal) {

        return paymentService.processPayment(
                request, principal.getName());
    }

    @GetMapping("/player/payments")
    public List<PaymentResponse> getMyPayments(
            Principal principal) {

        return paymentService.getMyPayments(
                principal.getName());
    }

    @GetMapping("/admin/payments")
    public List<PaymentResponse> getAllPayments() {

        return paymentService.getAllPayments();
    }
}