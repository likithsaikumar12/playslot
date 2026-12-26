package com.example.backend.service;

import com.example.backend.dto.VenueRequest;
import com.example.backend.dto.VenueResponse;
import com.example.backend.entity.User;
import com.example.backend.entity.Venue;
import com.example.backend.enums.Role;
import com.example.backend.repository.UserRepository;
import com.example.backend.repository.VenueRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class VenueService {

    private final VenueRepository venueRepository;
    private final UserRepository userRepository;

    public VenueService(
            VenueRepository venueRepository,
            UserRepository userRepository) {

        this.venueRepository = venueRepository;
        this.userRepository = userRepository;
    }

    // Add venue
    public VenueResponse createVenue(
            VenueRequest request, String email) {

        User owner = getApprovedOwner(email);

        Venue venue = new Venue();

        updateFields(venue, request);

        venue.setOwner(owner);
        venue.setActive(true);

        return mapToResponse(
                venueRepository.save(venue));
    }

    // Get all public venues
    public List<VenueResponse> getAllVenues() {

        return venueRepository
                .findByActiveTrueAndOwner_EnabledTrueAndOwner_ApprovedTrue()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get public venue by ID
    public VenueResponse getVenueById(Long id) {

        Venue venue = findVenue(id);

        if (!venue.isActive()
                || !venue.getOwner().isEnabled()
                || !venue.getOwner().isApproved()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Venue not available");
        }

        return mapToResponse(venue);
    }

    // Get owner's venues
    public List<VenueResponse> getMyVenues(
            String email) {

        User owner = getApprovedOwner(email);

        return venueRepository
                .findByOwner_Id(owner.getId())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Update venue
    public VenueResponse updateVenue(
            Long id,
            VenueRequest request,
            String email) {

        User owner = getApprovedOwner(email);

        Venue venue = findVenue(id);

        checkOwnership(venue, owner);

        updateFields(venue, request);

        return mapToResponse(
                venueRepository.save(venue));
    }

    // Deactivate venue
    public VenueResponse deactivateVenue(
            Long id, String email) {

        User owner = getApprovedOwner(email);

        Venue venue = findVenue(id);

        checkOwnership(venue, owner);

        venue.setActive(false);

        return mapToResponse(
                venueRepository.save(venue));
    }

    // Activate venue
    public VenueResponse activateVenue(
            Long id, String email) {

        User owner = getApprovedOwner(email);

        Venue venue = findVenue(id);

        checkOwnership(venue, owner);

        venue.setActive(true);

        return mapToResponse(
                venueRepository.save(venue));
    }

    // Validate owner
    private User getApprovedOwner(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"));

        if (user.getRole() != Role.OWNER
                || !user.isEnabled()
                || !user.isApproved()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Approved owner access required");
        }

        return user;
    }

    // Find venue
    private Venue findVenue(Long id) {

        return venueRepository.findById(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Venue not found"));
    }

    // Prevent modifying another owner's venue
    private void checkOwnership(
            Venue venue, User owner) {

        if (!venue.getOwner().getId()
                .equals(owner.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not own this venue");
        }
    }

    // Set venue details
    private void updateFields(
            Venue venue, VenueRequest request) {

        venue.setName(request.name());
        venue.setDescription(request.description());
        venue.setAddress(request.address());
        venue.setCity(request.city());
        venue.setSportType(request.sportType());
        venue.setPricePerHour(request.pricePerHour());
        venue.setImageUrl(request.imageUrl());
    }

    // Convert entity to DTO
    private VenueResponse mapToResponse(Venue venue) {

        return new VenueResponse(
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
        );
    }
}