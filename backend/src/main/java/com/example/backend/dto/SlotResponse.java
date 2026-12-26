package com.example.backend.dto;

import com.example.backend.enums.SlotStatus;
import java.time.LocalDate;
import java.time.LocalTime;
import java.math.BigDecimal;

public record SlotResponse(
    Long id,
    Long venueId,
    String venueName,
    LocalDate date,
    LocalTime startTime,
    LocalTime endTime,
    BigDecimal price,
    SlotStatus status
) {}