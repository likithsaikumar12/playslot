package com.example.backend.dto;

import com.example.backend.enums.SportType;
import java.math.BigDecimal;

public record VenueResponse(
    Long id,
    String name,
    String description,
    String address,
    String city,
    SportType sportType,
    BigDecimal pricePerHour,
    String imageUrl,
    boolean active,
    Long ownerId,
    String ownerName
) {}