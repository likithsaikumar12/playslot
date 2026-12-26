package com.example.backend.service;

import com.example.backend.dto.*;
import com.example.backend.entity.*;
import com.example.backend.enums.*;
import com.example.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;

import org.springframework.transaction.annotation.Isolation;


@Service
public class FlexibleBookingService {

    private final VenueRepository venueRepository;
    private final UserRepository userRepository;
    private final SlotRepository slotRepository;
    private final BookingRepository bookingRepository;
    private final AvailabilityService availabilityService;

    private static final ZoneId ZONE =
            ZoneId.of("Asia/Kolkata");

    public FlexibleBookingService(
            VenueRepository venueRepository,
            UserRepository userRepository,
            SlotRepository slotRepository,
            BookingRepository bookingRepository,
            AvailabilityService availabilityService) {

        this.venueRepository = venueRepository;
        this.userRepository = userRepository;
        this.slotRepository = slotRepository;
        this.bookingRepository = bookingRepository;
        this.availabilityService = availabilityService;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookingResponse createBooking(
            String email,
            FlexibleBookingRequest request) {

        // Find player

        User player = userRepository
            .findByEmail(email)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Player not found"
                )
            );

        if (player.getRole() != Role.PLAYER
                || !player.isEnabled()) {

            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Only active players can book"
            );
        }

        // Lock venue to prevent overlapping bookings

        Venue venue = venueRepository
            .findByIdForUpdate(request.venueId())
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Venue not found"
                )
            );

        LocalTime start = request.startTime();

        LocalTime end = request.endTime();

        // Validate selected time

        validateTimeRange(start, end);

        LocalDateTime now =
                LocalDateTime.now(ZONE);

        if (!LocalDateTime.of(request.date(), start)
                .isAfter(now)) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Booking time must be in the future"
            );
        }

        // Calculate current availability

        AvailabilityResponse availability =
            availabilityService.getAvailability(
                venue.getId(),
                request.date()
            );

        if (!availability.open()) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Venue is closed on this date"
            );
        }

        if (start.isBefore(availability.openingTime())
                || end.isAfter(availability.closingTime())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Selected time is outside working hours"
            );
        }

        // Calculate booking price

        BigDecimal totalAmount =
            calculatePrice(
                availability,
                start,
                end
            );

        // Create dynamic slot

        Slot slot = new Slot();

        slot.setVenue(venue);
        slot.setDate(request.date());
        slot.setStartTime(start);
        slot.setEndTime(end);
        slot.setPrice(totalAmount);
        slot.setStatus(SlotStatus.RESERVED);

        Slot savedSlot = slotRepository.save(slot);

        // Create booking

        Booking booking = new Booking();

        booking.setPlayer(player);
        booking.setSlot(savedSlot);
        booking.setTotalAmount(totalAmount);
        booking.setStatus(
            BookingStatus.PENDING_PAYMENT
        );
        booking.setBookedAt(
            LocalDateTime.now(ZONE)
        );

        Booking savedBooking =
            bookingRepository.save(booking);

        return new BookingResponse(

            savedBooking.getId(),

            player.getId(),

            player.getFullName(),

            venue.getId(),

            venue.getName(),

            savedSlot.getId(),

            savedSlot.getDate(),

            savedSlot.getStartTime(),

            savedSlot.getEndTime(),

            savedBooking.getTotalAmount(),

            savedBooking.getStatus(),

            savedBooking.getBookedAt()
        );
    }

    // Validate duration and interval

    private void validateTimeRange(
            LocalTime start,
            LocalTime end) {

        if (!start.isBefore(end)) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "End time must be after start time"
            );
        }

        if (start.getMinute() % 15 != 0
                || end.getMinute() % 15 != 0
                || start.getSecond() != 0
                || end.getSecond() != 0
                || start.getNano() != 0
                || end.getNano() != 0) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Select time in 15-minute intervals"
            );
        }

        long duration = Duration.between(
            start, end
        ).toMinutes();

        if (duration < 30) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Minimum booking duration is 30 minutes"
            );
        }
    }

    // Calculate price from availability segments

    private BigDecimal calculatePrice(
            AvailabilityResponse availability,
            LocalTime start,
            LocalTime end) {

        BigDecimal weightedAmount =
                BigDecimal.ZERO;

        long coveredMinutes = 0;

        for (AvailabilitySegment segment :
                availability.segments()) {

            LocalTime overlapStart =
                start.isAfter(segment.startTime())
                    ? start
                    : segment.startTime();

            LocalTime overlapEnd =
                end.isBefore(segment.endTime())
                    ? end
                    : segment.endTime();

            if (!overlapStart.isBefore(overlapEnd)) {

                continue;
            }

            if (!"AVAILABLE".equals(segment.status())) {

                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Selected time is no longer available"
                );
            }

            long minutes = Duration.between(
                overlapStart,
                overlapEnd
            ).toMinutes();

            weightedAmount = weightedAmount.add(
                segment.hourlyRate().multiply(
                    BigDecimal.valueOf(minutes)
                )
            );

            coveredMinutes += minutes;
        }

        long requestedMinutes =
            Duration.between(start, end).toMinutes();

        if (coveredMinutes != requestedMinutes) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Selected time is not fully available"
            );
        }

        return weightedAmount.divide(
            BigDecimal.valueOf(60),
            2,
            RoundingMode.HALF_UP
        );
    }
}