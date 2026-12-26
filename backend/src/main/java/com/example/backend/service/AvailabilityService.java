package com.example.backend.service;

import com.example.backend.dto.*;
import com.example.backend.entity.*;
import com.example.backend.enums.SlotStatus;
import com.example.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Service
public class AvailabilityService {

    private static final ZoneId ZONE =
            ZoneId.of("Asia/Kolkata");

    private static final int INTERVAL = 15;

    private static final int MINIMUM_BOOKING = 30;

    private static final int ADVANCE_DAYS = 30;

    private final VenueRepository venueRepository;

    private final VenueScheduleRepository scheduleRepository;

    private final ScheduleOverrideRepository overrideRepository;

    private final SlotRepository slotRepository;

    public AvailabilityService(
            VenueRepository venueRepository,
            VenueScheduleRepository scheduleRepository,
            ScheduleOverrideRepository overrideRepository,
            SlotRepository slotRepository) {

        this.venueRepository = venueRepository;
        this.scheduleRepository = scheduleRepository;
        this.overrideRepository = overrideRepository;
        this.slotRepository = slotRepository;
    }

    @Transactional(readOnly = true)
    public AvailabilityResponse getAvailability(
            Long venueId,
            LocalDate date) {

        LocalDateTime now = LocalDateTime.now(ZONE);

        LocalDate today = now.toLocalDate();

        // Validate booking date

        if (date.isBefore(today)
                || date.isAfter(today.plusDays(ADVANCE_DAYS))) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Select a date within the next 30 days"
            );
        }

        // Find venue

        Venue venue = venueRepository
            .findById(venueId)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Venue not found"
                )
            );

        if (!venue.isActive()
                || !venue.getOwner().isEnabled()
                || !venue.getOwner().isApproved()) {

            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Venue is unavailable"
            );
        }

        // Load weekly schedule

        VenueSchedule schedule = scheduleRepository
            .findByVenue_IdAndDayOfWeek(
                venueId,
                date.getDayOfWeek()
            )
            .orElse(null);

        // Load date-specific overrides

        List<ScheduleOverride> overrides =
            overrideRepository
                .findByVenue_IdAndDateOrderByIdAsc(
                    venueId, date
                );

        // Check full-day closure

        boolean closed = overrides.stream()
            .anyMatch(item ->
                item.getOverrideType()
                    == ScheduleOverrideType.CLOSED
            );

        if (closed) {

            return closedResponse(venueId, date);
        }

        // Check custom working hours

        ScheduleOverride customHours = overrides.stream()
            .filter(item ->
                item.getOverrideType()
                    == ScheduleOverrideType.CUSTOM_HOURS
            )
            .findFirst()
            .orElse(null);

        if (customHours == null
                && (schedule == null
                || !schedule.isEnabled())) {

            return closedResponse(venueId, date);
        }

        LocalTime openingTime;

        LocalTime closingTime;

        BigDecimal baseRate;

        if (customHours != null) {

            openingTime = customHours.getStartTime();

            closingTime = customHours.getEndTime();

        } else {

            openingTime = schedule.getOpeningTime();

            closingTime = schedule.getClosingTime();
        }

        baseRate = schedule != null
            ? schedule.getHourlyRate()
            : venue.getPricePerHour();

        // Load existing slots

        List<Slot> existingSlots = slotRepository
            .findByVenue_IdAndDateOrderByStartTimeAsc(
                venueId, date
            );

        List<AvailabilitySegment> segments =
                new ArrayList<>();

        LocalTime current = openingTime;

        // Calculate each 15-minute interval

        while (current.isBefore(closingTime)) {

            LocalTime next = current.plusMinutes(INTERVAL);

            if (!next.isAfter(current)
                    || next.isAfter(closingTime)) {

                break;
            }

            String status = "AVAILABLE";

            BigDecimal rate = baseRate;

            // Check special prices and maintenance

            for (ScheduleOverride override : overrides) {

                if (override.getStartTime() == null
                        || override.getEndTime() == null) {

                    continue;
                }

                if (!overlaps(
                        current,
                        next,
                        override.getStartTime(),
                        override.getEndTime())) {

                    continue;
                }

                if (override.getOverrideType()
                        == ScheduleOverrideType.BLOCKED) {

                    status = "BLOCKED";
                }

                if (override.getOverrideType()
                        == ScheduleOverrideType.CUSTOM_PRICE) {

                    rate = override.getHourlyRate();
                }
            }

            // Protect existing bookings and reservations

            for (Slot slot : existingSlots) {

                if (!overlaps(
                        current,
                        next,
                        slot.getStartTime(),
                        slot.getEndTime())) {

                    continue;
                }

                if (slot.getStatus() == SlotStatus.BOOKED) {

                    status = "BOOKED";

                    break;
                }

                if (slot.getStatus() == SlotStatus.RESERVED) {

                    status = "RESERVED";

                } else if (
                    slot.getStatus() == SlotStatus.BLOCKED
                    && !status.equals("RESERVED")) {

                    status = "BLOCKED";
                }
            }

            // Prevent bookings in the past

            if (status.equals("AVAILABLE")
                    && !LocalDateTime.of(date, current)
                        .isAfter(now)) {

                status = "PAST";
            }

            segments.add(
                new AvailabilitySegment(
                    current,
                    next,
                    status,
                    rate
                )
            );

            current = next;
        }

        return new AvailabilityResponse(

            venueId,

            date,

            true,

            openingTime,

            closingTime,

            INTERVAL,

            MINIMUM_BOOKING,

            mergeSegments(segments)
        );
    }

    // Check whether two time ranges overlap

    private boolean overlaps(
            LocalTime firstStart,
            LocalTime firstEnd,
            LocalTime secondStart,
            LocalTime secondEnd) {

        return firstStart.isBefore(secondEnd)
                && firstEnd.isAfter(secondStart);
    }

    // Merge adjacent intervals with same status and price

    private List<AvailabilitySegment> mergeSegments(
            List<AvailabilitySegment> segments) {

        List<AvailabilitySegment> merged =
                new ArrayList<>();

        for (AvailabilitySegment current : segments) {

            if (merged.isEmpty()) {

                merged.add(current);

                continue;
            }

            int lastIndex = merged.size() - 1;

            AvailabilitySegment previous =
                    merged.get(lastIndex);

            boolean sameStatus = previous.status()
                    .equals(current.status());

            boolean samePrice = previous.hourlyRate()
                    .compareTo(current.hourlyRate()) == 0;

            boolean adjacent = previous.endTime()
                    .equals(current.startTime());

            if (sameStatus && samePrice && adjacent) {

                merged.set(
                    lastIndex,
                    new AvailabilitySegment(
                        previous.startTime(),
                        current.endTime(),
                        previous.status(),
                        previous.hourlyRate()
                    )
                );

            } else {

                merged.add(current);
            }
        }

        return merged;
    }

    // Response when venue is closed

    private AvailabilityResponse closedResponse(
            Long venueId,
            LocalDate date) {

        return new AvailabilityResponse(

            venueId,

            date,

            false,

            null,

            null,

            INTERVAL,

            MINIMUM_BOOKING,

            List.of()
        );
    }
}