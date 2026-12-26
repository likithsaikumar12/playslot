package com.example.backend.dto;

import jakarta.validation.constraints.NotNull;

public record BookingRequest(

    @NotNull
    Long slotId

) {}