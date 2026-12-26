package com.example.backend.dto;

import com.example.backend.enums.BookingStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;

public record BookingResponse(

    Long id,
    Long playerId,
    String playerName,
    Long venueId,
    String venueName,
    Long slotId,
    LocalDate date,
    LocalTime startTime,
    LocalTime endTime,
    BigDecimal totalAmount,
    BookingStatus status,
    LocalDateTime bookedAt

) {}