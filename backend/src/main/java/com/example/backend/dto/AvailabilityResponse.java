package com.example.backend.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record AvailabilityResponse(

    Long venueId,

    LocalDate date,

    boolean open,

    LocalTime openingTime,

    LocalTime closingTime,

    int intervalMinutes,

    int minimumBookingMinutes,

    List<AvailabilitySegment> segments

) {}