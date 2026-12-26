package com.example.backend.dto;

import com.example.backend.enums.SportType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record VenueRequest(

    @NotBlank
    String name,

    @Size(max = 2000)
    String description,

    @NotBlank
    String address,

    @NotBlank
    String city,

    @NotNull
    SportType sportType,

    @NotNull
    @DecimalMin("1.00")
    @Digits(integer = 8, fraction = 2)
    BigDecimal pricePerHour,

    String imageUrl

) {}