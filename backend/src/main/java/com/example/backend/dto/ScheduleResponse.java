package com.example.backend.dto;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalTime;

public record ScheduleResponse(

    Long id,
    Long venueId,
    DayOfWeek dayOfWeek,
    LocalTime openingTime,
    LocalTime closingTime,
    BigDecimal hourlyRate,
    boolean enabled

) {}