package com.example.backend.controller;

import com.example.backend.dto.*;
import com.example.backend.service.ScheduleService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.format.annotation.DateTimeFormat;

import java.security.Principal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/owner/venues/{venueId}")
public class ScheduleController {

    private final ScheduleService scheduleService;

    public ScheduleController(
            ScheduleService scheduleService) {

        this.scheduleService = scheduleService;
    }

    // Apply same schedule every day

    @PutMapping("/schedules/daily")
    public List<ScheduleResponse> setDailySchedule(

            @PathVariable Long venueId,
            @Valid @RequestBody ScheduleRequest request,
            Principal principal) {

        return scheduleService.setDailySchedule(
            venueId,
            principal.getName(),
            request
        );
    }

    // Customize individual weekday

    @PutMapping("/schedules/{day}")
    public ScheduleResponse setDaySchedule(

            @PathVariable Long venueId,
            @PathVariable DayOfWeek day,
            @Valid @RequestBody ScheduleRequest request,
            Principal principal) {

        return scheduleService.setDaySchedule(
            venueId,
            day,
            principal.getName(),
            request
        );
    }

    // Get weekly timetable

    @GetMapping("/schedules")
    public List<ScheduleResponse> getSchedules(

            @PathVariable Long venueId,
            Principal principal) {

        return scheduleService.getSchedules(
            venueId,
            principal.getName()
        );
    }

    // Create custom date override

    @PostMapping("/schedule-overrides")
    @ResponseStatus(HttpStatus.CREATED)
    public ScheduleOverrideResponse createOverride(

            @PathVariable Long venueId,
            @Valid @RequestBody
                ScheduleOverrideRequest request,
            Principal principal) {

        return scheduleService.createOverride(
            venueId,
            principal.getName(),
            request
        );
    }

    // Get overrides between dates

    @GetMapping("/schedule-overrides")
    public List<ScheduleOverrideResponse> getOverrides(

            @PathVariable Long venueId,

            @RequestParam
            @DateTimeFormat(
                iso = DateTimeFormat.ISO.DATE
            )
            LocalDate from,

            @RequestParam
            @DateTimeFormat(
                iso = DateTimeFormat.ISO.DATE
            )
            LocalDate to,

            Principal principal) {

        return scheduleService.getOverrides(
            venueId,
            principal.getName(),
            from,
            to
        );
    }

    // Delete override

    @DeleteMapping("/schedule-overrides/{overrideId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteOverride(

            @PathVariable Long venueId,
            @PathVariable Long overrideId,
            Principal principal) {

        scheduleService.deleteOverride(
            venueId,
            overrideId,
            principal.getName()
        );
    }
}