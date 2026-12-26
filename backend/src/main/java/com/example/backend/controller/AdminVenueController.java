package com.example.backend.controller;

import com.example.backend.dto.VenueResponse;
import com.example.backend.repository.VenueRepository;

import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@RestController
@RequestMapping("/api/admin/venues")
public class AdminVenueController {

    private final VenueRepository venueRepository;

    public AdminVenueController(
            VenueRepository venueRepository) {

        this.venueRepository = venueRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<VenueResponse> getAllVenues() {

        return venueRepository.findAll()
                .stream()
                .map(venue -> new VenueResponse(
                        venue.getId(),
                        venue.getName(),
                        venue.getDescription(),
                        venue.getAddress(),
                        venue.getCity(),
                        venue.getSportType(),
                        venue.getPricePerHour(),
                        venue.getImageUrl(),
                        venue.isActive(),
                        venue.getOwner().getId(),
                        venue.getOwner().getFullName()
                ))
                .toList();
    }
}