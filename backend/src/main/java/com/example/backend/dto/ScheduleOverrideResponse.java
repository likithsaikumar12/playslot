package com.example.backend.dto;

import com.example.backend.entity.ScheduleOverrideType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public record ScheduleOverrideResponse(

    Long id,
    Long venueId,
    LocalDate date,
    LocalTime startTime,
    LocalTime endTime,
    ScheduleOverrideType overrideType,
    BigDecimal hourlyRate,
    String reason

) {}