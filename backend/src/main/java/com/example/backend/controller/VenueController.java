package com.example.backend.controller;

import com.example.backend.dto.VenueRequest;
import com.example.backend.dto.VenueResponse;
import com.example.backend.service.VenueService;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api")
public class VenueController {

    private final VenueService venueService;

    public VenueController(VenueService venueService) {
        this.venueService = venueService;
    }

    @PostMapping("/owner/venues")
    @ResponseStatus(HttpStatus.CREATED)
    public VenueResponse createVenue(
            @Valid @RequestBody VenueRequest request,
            Principal principal) {

        return venueService.createVenue(
                request, principal.getName());
    }

    @GetMapping("/venues")
    public List<VenueResponse> getAllVenues() {

        return venueService.getAllVenues();
    }

    @GetMapping("/venues/{id}")
    public VenueResponse getVenueById(
            @PathVariable("id") Long id) {

        return venueService.getVenueById(id);
    }

    @GetMapping("/owner/venues")
    public List<VenueResponse> getMyVenues(
            Principal principal) {

        return venueService.getMyVenues(
                principal.getName());
    }

    @PutMapping("/owner/venues/{id}")
    public VenueResponse updateVenue(
            @PathVariable("id") Long id,
            @Valid @RequestBody VenueRequest request,
            Principal principal) {

        return venueService.updateVenue(
                id, request, principal.getName());
    }

    @PatchMapping("/owner/venues/{id}/deactivate")
    public VenueResponse deactivateVenue(
            @PathVariable("id") Long id,
            Principal principal) {

        return venueService.deactivateVenue(
                id, principal.getName());
    }

    @PatchMapping("/owner/venues/{id}/activate")
    public VenueResponse activateVenue(
            @PathVariable("id") Long id,
            Principal principal) {

        return venueService.activateVenue(
                id, principal.getName());
    }
}