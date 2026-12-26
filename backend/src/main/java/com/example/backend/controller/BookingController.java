package com.example.backend.controller;

import com.example.backend.dto.BookingRequest;
import com.example.backend.dto.BookingResponse;
import com.example.backend.service.BookingService;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(
            BookingService bookingService) {

        this.bookingService = bookingService;
    }

    @PostMapping("/player/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse createBooking(
            @Valid @RequestBody BookingRequest request,
            Principal principal) {

        return bookingService.createBooking(
                request, principal.getName());
    }

    @GetMapping("/player/bookings")
    public List<BookingResponse> getMyBookings(
            Principal principal) {

        return bookingService.getMyBookings(
                principal.getName());
    }

    @PatchMapping("/player/bookings/{id}/cancel")
    public BookingResponse cancelBooking(
            @PathVariable("id") Long id,
            Principal principal) {

        return bookingService.cancelBooking(
                id, principal.getName());
    }

    @GetMapping("/owner/bookings")
    public List<BookingResponse> getOwnerBookings(
            Principal principal) {

        return bookingService.getOwnerBookings(
                principal.getName());
    }

    @GetMapping("/admin/bookings")
    public List<BookingResponse> getAllBookings() {

        return bookingService.getAllBookings();
    }
}