package com.example.backend.repository;

import com.example.backend.entity.VenueSchedule;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.DayOfWeek;
import java.util.List;
import java.util.Optional;

public interface VenueScheduleRepository
        extends JpaRepository<VenueSchedule, Long> {

    List<VenueSchedule> findByVenue_Id(Long venueId);

    Optional<VenueSchedule> findByVenue_IdAndDayOfWeek(
        Long venueId,
        DayOfWeek dayOfWeek
    );
}