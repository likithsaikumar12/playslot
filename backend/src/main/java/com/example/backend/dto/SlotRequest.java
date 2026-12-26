package com.example.backend.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.math.BigDecimal;

public record SlotRequest(

    @NotNull
    Long venueId,

    @NotNull
    @FutureOrPresent
    LocalDate date,

    @NotNull
    LocalTime startTime,

    @NotNull
    LocalTime endTime,

    @DecimalMin("1.00")
    @Digits(integer = 8, fraction = 2)
    BigDecimal price

) {}