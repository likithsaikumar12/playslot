package com.example.backend.dto;

import java.math.BigDecimal;
import java.time.LocalTime;

public record AvailabilitySegment(

    LocalTime startTime,

    LocalTime endTime,

    String status,

    BigDecimal hourlyRate

) {}