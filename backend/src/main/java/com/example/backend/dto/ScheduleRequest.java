package com.example.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalTime;

public record ScheduleRequest(

    @NotNull
    LocalTime openingTime,

    @NotNull
    LocalTime closingTime,

    @NotNull
    @DecimalMin("0.01")
    @Digits(integer = 8, fraction = 2)
    BigDecimal hourlyRate,

    @NotNull
    Boolean enabled

) {}