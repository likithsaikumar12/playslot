package com.example.backend.controller;

import com.example.backend.dto.AvailabilityResponse;
import com.example.backend.service.AvailabilityService;

import org.springframework.web.bind.annotation.*;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/venues")
public class AvailabilityController {

    private final AvailabilityService availabilityService;

    public AvailabilityController(
            AvailabilityService availabilityService) {

        this.availabilityService = availabilityService;
    }

    @GetMapping("/{venueId}/availability")
    public AvailabilityResponse getAvailability(

            @PathVariable Long venueId,

            @RequestParam
            @DateTimeFormat(
                iso = DateTimeFormat.ISO.DATE
            )
            LocalDate date) {

        return availabilityService.getAvailability(
            venueId,
            date
        );
    }
}