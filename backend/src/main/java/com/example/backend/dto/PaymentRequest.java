package com.example.backend.dto;

import com.example.backend.enums.PaymentMethod;
import jakarta.validation.constraints.NotNull;

public record PaymentRequest(

    @NotNull
    Long bookingId,

    @NotNull
    PaymentMethod paymentMethod,

    @NotNull
    Boolean simulateSuccess

) {}