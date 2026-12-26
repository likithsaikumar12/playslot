package com.example.backend.dto;

import com.example.backend.enums.PaymentMethod;
import com.example.backend.enums.PaymentStatus;
import com.example.backend.enums.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(

    Long id,
    Long bookingId,
    String transactionId,
    BigDecimal amount,
    PaymentMethod paymentMethod,
    PaymentStatus status,
    BookingStatus bookingStatus,
    LocalDateTime paidAt

) {}