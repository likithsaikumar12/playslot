package com.example.backend.controller;

import com.example.backend.dto.SlotRequest;
import com.example.backend.dto.SlotResponse;
import com.example.backend.service.SlotService;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api")
public class SlotController {

    private final SlotService slotService;

    public SlotController(SlotService slotService) {
        this.slotService = slotService;
    }

    @PostMapping("/owner/slots")
    @ResponseStatus(HttpStatus.CREATED)
    public SlotResponse createSlot(
            @Valid @RequestBody SlotRequest request,
            Principal principal) {

        return slotService.createSlot(
                request, principal.getName());
    }

    @GetMapping("/venues/{venueId}/slots")
    public List<SlotResponse> getAvailableSlots(
            @PathVariable("venueId") Long venueId,
            @RequestParam("date")
            @DateTimeFormat(
                iso = DateTimeFormat.ISO.DATE)
            LocalDate date) {

        return slotService.getAvailableSlots(
                venueId, date);
    }

    @GetMapping("/owner/venues/{venueId}/slots")
    public List<SlotResponse> getOwnerSlots(
            @PathVariable("venueId") Long venueId,
            @RequestParam("date")
            @DateTimeFormat(
                iso = DateTimeFormat.ISO.DATE)
            LocalDate date,
            Principal principal) {

        return slotService.getOwnerSlots(
                venueId, date, principal.getName());
    }

    @PatchMapping("/owner/slots/{id}/block")
    public SlotResponse blockSlot(
            @PathVariable("id") Long id,
            Principal principal) {

        return slotService.blockSlot(
                id, principal.getName());
    }

    @PatchMapping("/owner/slots/{id}/unblock")
    public SlotResponse unblockSlot(
            @PathVariable("id") Long id,
            Principal principal) {

        return slotService.unblockSlot(
                id, principal.getName());
    }
}