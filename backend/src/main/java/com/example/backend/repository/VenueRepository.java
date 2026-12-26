package com.example.backend.repository;

import com.example.backend.entity.Venue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface VenueRepository
        extends JpaRepository<Venue, Long> {

    List<Venue> findByActiveTrueAndOwner_EnabledTrueAndOwner_ApprovedTrue();

    List<Venue> findByOwner_Id(Long ownerId);

    @Query(
        value = "SELECT * FROM venues WHERE id = :id FOR UPDATE",
        nativeQuery = true
    )
    Optional<Venue> findByIdForUpdate(@Param("id") Long id);
}