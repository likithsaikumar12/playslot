package com.example.backend.service;

import com.example.backend.dto.*;
import com.example.backend.entity.*;
import com.example.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;

import com.example.backend.enums.SlotStatus;
import org.springframework.transaction.annotation.Isolation;

@Service
public class ScheduleService {

    private final VenueRepository venueRepository;
    private final VenueScheduleRepository scheduleRepository;
    private final ScheduleOverrideRepository overrideRepository;
    private final SlotRepository slotRepository;

    public ScheduleService(
            VenueRepository venueRepository,
            VenueScheduleRepository scheduleRepository,
            ScheduleOverrideRepository overrideRepository,
            SlotRepository slotRepository) {

        this.venueRepository = venueRepository;
        this.scheduleRepository = scheduleRepository;
        this.overrideRepository = overrideRepository;
        this.slotRepository = slotRepository;
    }

    // Verify venue ownership and owner approval

    private Venue getOwnedVenue(
            Long venueId, String email) {

        Venue venue = venueRepository
                .findByIdForUpdate(venueId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Venue not found"));

        User owner = venue.getOwner();

        if (!owner.getEmail().equalsIgnoreCase(email)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not own this venue");
        }

        if (!owner.isEnabled() || !owner.isApproved()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Owner account is not approved or active");
        }

        return venue;
    }

    // Validate opening and closing times

    private void validateTimes(
            LocalTime start, LocalTime end) {

        if (start == null || end == null
                || !start.isBefore(end)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "End time must be after start time");
        }

        if (start.getMinute() % 15 != 0
                || end.getMinute() % 15 != 0
                || start.getSecond() != 0
                || end.getSecond() != 0
                || start.getNano() != 0
                || end.getNano() != 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Times must follow 15-minute intervals");
        }
    }

    // Save or update one weekday

    private ScheduleResponse saveDay(
            Venue venue,
            DayOfWeek day,
            ScheduleRequest request) {

        VenueSchedule schedule = scheduleRepository
                .findByVenue_IdAndDayOfWeek(
                        venue.getId(), day)
                .orElseGet(VenueSchedule::new);

        schedule.setVenue(venue);
        schedule.setDayOfWeek(day);
        schedule.setOpeningTime(request.openingTime());
        schedule.setClosingTime(request.closingTime());
        schedule.setHourlyRate(request.hourlyRate());
        schedule.setEnabled(request.enabled());

        return toResponse(
                scheduleRepository.save(schedule));
    }

    // Apply the same timetable to all seven days

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public List<ScheduleResponse> setDailySchedule(
            Long venueId,
            String email,
            ScheduleRequest request) {

        Venue venue = getOwnedVenue(venueId, email);
        protectExistingBookings(venueId, null, null);

        validateTimes(
                request.openingTime(),
                request.closingTime());

        List<ScheduleResponse> responses = new ArrayList<>();

        for (DayOfWeek day : DayOfWeek.values()) {

            responses.add(
                    saveDay(venue, day, request));
        }

        return responses;
    }

    // Customize an individual weekday

    @Transactional
    public ScheduleResponse setDaySchedule(
            Long venueId,
            DayOfWeek day,
            String email,
            ScheduleRequest request) {

        Venue venue = getOwnedVenue(venueId, email);
        protectExistingBookings(venueId, day, null);

        validateTimes(
                request.openingTime(),
                request.closingTime());

        return saveDay(venue, day, request);
    }

    // Retrieve complete weekly timetable

    @Transactional
    public List<ScheduleResponse> getSchedules(
            Long venueId, String email) {

        getOwnedVenue(venueId, email);

        return scheduleRepository
                .findByVenue_Id(venueId)
                .stream()
                .sorted(
                        Comparator.comparing(
                                VenueSchedule::getDayOfWeek))
                .map(this::toResponse)
                .toList();
    }

    // Create a date-specific override

    @Transactional
    public ScheduleOverrideResponse createOverride(
            Long venueId,
            String email,
            ScheduleOverrideRequest request) {

        Venue venue = getOwnedVenue(venueId, email);

        LocalDate today = LocalDate.now(
                ZoneId.of("Asia/Kolkata"));

        if (request.date().isBefore(today)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot customize a past date");
        }

        ScheduleOverrideType type = request.overrideType();
        if (type != ScheduleOverrideType.CUSTOM_PRICE) {

            protectExistingBookings(
                    venueId,
                    null,
                    request.date());
        }

        if (type != ScheduleOverrideType.CLOSED) {

            validateTimes(
                    request.startTime(),
                    request.endTime());
        }

        if (type == ScheduleOverrideType.CUSTOM_PRICE
                && request.hourlyRate() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Hourly rate is required");
        }

        if (type != ScheduleOverrideType.CUSTOM_PRICE
                && request.hourlyRate() != null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Hourly rate is only allowed for CUSTOM_PRICE");
        }

        if (type == ScheduleOverrideType.CLOSED
                && (request.startTime() != null
                        || request.endTime() != null)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Full-day closure does not require times");
        }

        List<ScheduleOverride> existing = overrideRepository
                .findByVenue_IdAndDateOrderByIdAsc(
                        venueId, request.date());

        for (ScheduleOverride item : existing) {

            ScheduleOverrideType oldType = item.getOverrideType();

            if (type == ScheduleOverrideType.CLOSED
                    || oldType == ScheduleOverrideType.CLOSED) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A conflicting date override already exists");
            }

            if (type == ScheduleOverrideType.CUSTOM_HOURS
                    && oldType == type) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Custom hours already exist for this date");
            }

            boolean overlaps = request.startTime().isBefore(item.getEndTime())
                    && request.endTime().isAfter(item.getStartTime());

            if (type == oldType && overlaps) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Overlapping override already exists");
            }
        }

        ScheduleOverride override = new ScheduleOverride();

        override.setVenue(venue);
        override.setDate(request.date());
        override.setStartTime(request.startTime());
        override.setEndTime(request.endTime());
        override.setOverrideType(type);
        override.setHourlyRate(request.hourlyRate());
        override.setReason(request.reason());

        return toOverrideResponse(
                overrideRepository.save(override));
    }

    // Retrieve date overrides

    @Transactional
    public List<ScheduleOverrideResponse> getOverrides(
            Long venueId,
            String email,
            LocalDate from,
            LocalDate to) {

        getOwnedVenue(venueId, email);

        if (from.isAfter(to)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid date range");
        }

        return overrideRepository
                .findByVenue_IdAndDateBetweenOrderByDateAscIdAsc(
                        venueId, from, to)
                .stream()
                .map(this::toOverrideResponse)
                .toList();
    }

    // Delete an override

    @Transactional
    public void deleteOverride(
            Long venueId,
            Long overrideId,
            String email) {

        getOwnedVenue(venueId, email);

        ScheduleOverride override = overrideRepository
                .findByIdAndVenue_Id(
                        overrideId, venueId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Schedule override not found"));

        overrideRepository.delete(override);
        if (override.getOverrideType() == ScheduleOverrideType.CUSTOM_HOURS) {

            protectExistingBookings(
                    venueId,
                    null,
                    override.getDate());
        }
    }

    // Convert entity into response DTO

    private ScheduleResponse toResponse(
            VenueSchedule schedule) {

        return new ScheduleResponse(

                schedule.getId(),
                schedule.getVenue().getId(),
                schedule.getDayOfWeek(),
                schedule.getOpeningTime(),
                schedule.getClosingTime(),
                schedule.getHourlyRate(),
                schedule.isEnabled());
    }

    private ScheduleOverrideResponse toOverrideResponse(
            ScheduleOverride override) {

        return new ScheduleOverrideResponse(

                override.getId(),
                override.getVenue().getId(),
                override.getDate(),
                override.getStartTime(),
                override.getEndTime(),
                override.getOverrideType(),
                override.getHourlyRate(),
                override.getReason());
    }

    private void protectExistingBookings(
            Long venueId,
            DayOfWeek day,
            LocalDate specificDate) {

        LocalDateTime now = LocalDateTime.now(
                ZoneId.of("Asia/Kolkata"));

        List<Slot> slots = slotRepository
                .findByVenue_IdAndDateGreaterThanEqual(
                        venueId,
                        now.toLocalDate());

        for (Slot slot : slots) {

            if (specificDate != null
                    && !slot.getDate().equals(specificDate)) {

                continue;
            }

            if (day != null
                    && slot.getDate().getDayOfWeek() != day) {

                continue;
            }

            if (!LocalDateTime.of(
                    slot.getDate(),
                    slot.getEndTime()).isAfter(now)) {

                continue;
            }

            if (slot.getStatus() == SlotStatus.BOOKED
                    || slot.getStatus() == SlotStatus.RESERVED) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Active bookings exist for the affected dates");
            }
        }
    }
}