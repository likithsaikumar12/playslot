package com.example.backend.service;

import com.example.backend.dto.SlotRequest;
import com.example.backend.dto.SlotResponse;
import com.example.backend.entity.Slot;
import com.example.backend.entity.User;
import com.example.backend.entity.Venue;
import com.example.backend.enums.Role;
import com.example.backend.enums.SlotStatus;
import com.example.backend.repository.SlotRepository;
import com.example.backend.repository.VenueRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.Duration;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@Transactional
public class SlotService {

        private final SlotRepository slotRepository;
        private final VenueRepository venueRepository;

        private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

        public SlotService(
                        SlotRepository slotRepository,
                        VenueRepository venueRepository) {

                this.slotRepository = slotRepository;
                this.venueRepository = venueRepository;
        }

        // Create slot
        public SlotResponse createSlot(
                        SlotRequest request, String email) {

                Venue venue = venueRepository
                                .findByIdForUpdate(request.venueId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Venue not found"));

                checkOwnership(venue, email);

                if (!venue.isActive()) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Venue is inactive");
                }

                if (!request.endTime()
                                .isAfter(request.startTime())) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "End time must be after start time");
                }

                if (!LocalDateTime.of(
                                request.date(), request.startTime())
                                .isAfter(LocalDateTime.now(ZONE))) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Slot must be in the future");
                }

                boolean overlap = slotRepository
                                .existsByVenue_IdAndDateAndStartTimeLessThanAndEndTimeGreaterThan(
                                                request.venueId(),
                                                request.date(),
                                                request.endTime(),
                                                request.startTime());

                if (overlap) {
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Slot overlaps an existing slot");
                }

                BigDecimal price = request.price();

                if (price == null) {

                        long seconds = Duration.between(
                                        request.startTime(),
                                        request.endTime()).getSeconds();

                        price = venue.getPricePerHour()
                                        .multiply(BigDecimal.valueOf(seconds))
                                        .divide(BigDecimal.valueOf(3600),
                                                        2, RoundingMode.HALF_UP);
                }

                if (price.compareTo(BigDecimal.ONE) < 0
                                || price.compareTo(
                                                new BigDecimal("99999999.99")) > 0) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Invalid slot price");
                }

                Slot slot = new Slot();

                slot.setVenue(venue);
                slot.setDate(request.date());
                slot.setStartTime(request.startTime());
                slot.setEndTime(request.endTime());
                slot.setPrice(price);
                slot.setStatus(SlotStatus.AVAILABLE);

                return mapToResponse(slotRepository.save(slot));
        }

        // Get available slots for public
        public List<SlotResponse> getAvailableSlots(
                        Long venueId, LocalDate date) {

                Venue venue = findVenue(venueId);

                if (!venue.isActive()
                                || !venue.getOwner().isEnabled()
                                || !venue.getOwner().isApproved()) {

                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Venue not available");
                }

                return slotRepository
                                .findByVenue_IdAndDateAndStatusOrderByStartTimeAsc(
                                                venueId, date, SlotStatus.AVAILABLE)
                                .stream()
                                .filter(slot -> LocalDateTime.of(
                                                slot.getDate(), slot.getStartTime())
                                                .isAfter(LocalDateTime.now(ZONE)))
                                .map(this::mapToResponse)
                                .toList();
        }

        // Get all slots for owner
        public List<SlotResponse> getOwnerSlots(
                        Long venueId,
                        LocalDate date,
                        String email) {

                Venue venue = findVenue(venueId);

                checkOwnership(venue, email);

                return slotRepository
                                .findByVenue_IdAndDateOrderByStartTimeAsc(
                                                venueId, date)
                                .stream()
                                .map(this::mapToResponse)
                                .toList();
        }

        // Block slot
        public SlotResponse blockSlot(
                        Long id, String email) {

                Slot slot = findSlot(id);

                checkOwnership(slot.getVenue(), email);

                if (slot.getStatus() == SlotStatus.BOOKED
                                || slot.getStatus() == SlotStatus.RESERVED) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Booked or reserved slot cannot be blocked");
                }

                slot.setStatus(SlotStatus.BLOCKED);

                return mapToResponse(slotRepository.save(slot));
        }

        // Unblock slot
        public SlotResponse unblockSlot(
                        Long id, String email) {

                Slot slot = findSlot(id);

                checkOwnership(slot.getVenue(), email);

                if (slot.getStatus() != SlotStatus.BLOCKED) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Slot is not blocked");
                }

                if (!LocalDateTime.of(
                                slot.getDate(), slot.getStartTime())
                                .isAfter(LocalDateTime.now(ZONE))) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Slot has expired");
                }

                slot.setStatus(SlotStatus.AVAILABLE);

                return mapToResponse(slotRepository.save(slot));
        }

        // Find venue
        private Venue findVenue(Long id) {

                return venueRepository.findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Venue not found"));
        }

        // Find slot
        private Slot findSlot(Long id) {

                return slotRepository.findByIdForUpdate(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Slot not found"));
        }

        // Verify owner
        private void checkOwnership(
                        Venue venue, String email) {

                User owner = venue.getOwner();

                if (!owner.getEmail().equals(email)
                                || owner.getRole() != Role.OWNER
                                || !owner.isEnabled()
                                || !owner.isApproved()) {

                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Approved venue owner required");
                }
        }

        // Convert entity to DTO
        private SlotResponse mapToResponse(Slot slot) {

                return new SlotResponse(
                                slot.getId(),
                                slot.getVenue().getId(),
                                slot.getVenue().getName(),
                                slot.getDate(),
                                slot.getStartTime(),
                                slot.getEndTime(),
                                slot.getPrice(),
                                slot.getStatus());
        }
}