package com.example.backend.dto;

import com.example.backend.entity.ScheduleOverrideType;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public record ScheduleOverrideRequest(

    @NotNull
    LocalDate date,

    LocalTime startTime,

    LocalTime endTime,

    @NotNull
    ScheduleOverrideType overrideType,

    @DecimalMin("0.01")
    @Digits(integer = 8, fraction = 2)
    BigDecimal hourlyRate,

    @Size(max = 255)
    String reason

) {}