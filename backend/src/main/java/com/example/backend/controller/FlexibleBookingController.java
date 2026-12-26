package com.example.backend.controller;

import com.example.backend.dto.BookingResponse;
import com.example.backend.dto.FlexibleBookingRequest;
import com.example.backend.service.FlexibleBookingService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.security.Principal;

@RestController
@RequestMapping("/api/player/bookings")
public class FlexibleBookingController {

    private final FlexibleBookingService
            flexibleBookingService;

    public FlexibleBookingController(
            FlexibleBookingService
                flexibleBookingService) {

        this.flexibleBookingService =
                flexibleBookingService;
    }

    @PostMapping("/flexible")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse createBooking(

            @Valid @RequestBody
                FlexibleBookingRequest request,

            Principal principal) {

        return flexibleBookingService.createBooking(
            principal.getName(),
            request
        );
    }
}