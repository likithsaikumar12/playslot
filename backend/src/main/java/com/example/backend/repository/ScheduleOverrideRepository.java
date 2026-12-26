package com.example.backend.repository;

import com.example.backend.entity.ScheduleOverride;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ScheduleOverrideRepository
        extends JpaRepository<ScheduleOverride, Long> {

    List<ScheduleOverride>
        findByVenue_IdAndDateOrderByIdAsc(
            Long venueId,
            LocalDate date
        );

    List<ScheduleOverride>
        findByVenue_IdAndDateBetweenOrderByDateAscIdAsc(
            Long venueId,
            LocalDate startDate,
            LocalDate endDate
        );

    Optional<ScheduleOverride> findByIdAndVenue_Id(
        Long id,
        Long venueId
    );
}