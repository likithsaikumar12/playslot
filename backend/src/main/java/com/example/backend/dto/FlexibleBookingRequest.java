package com.example.backend.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalTime;

public record FlexibleBookingRequest(

    @NotNull
    Long venueId,

    @NotNull
    LocalDate date,

    @NotNull
    LocalTime startTime,

    @NotNull
    LocalTime endTime

) {}