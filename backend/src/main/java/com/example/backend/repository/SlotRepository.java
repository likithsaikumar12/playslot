package com.example.backend.repository;

import com.example.backend.entity.Slot;
import com.example.backend.enums.SlotStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface SlotRepository
                extends JpaRepository<Slot, Long> {

        List<Slot> findByVenue_IdAndDateOrderByStartTimeAsc(
                        Long venueId,
                        LocalDate date);

        List<Slot> findByVenue_IdAndDateAndStatusOrderByStartTimeAsc(
                        Long venueId,
                        LocalDate date,
                        SlotStatus status);

        boolean existsByVenue_IdAndDateAndStartTimeLessThanAndEndTimeGreaterThan(
                        Long venueId,
                        LocalDate date,
                        LocalTime endTime,
                        LocalTime startTime);

        @Query(value = "SELECT * FROM slots WHERE id = :id FOR UPDATE", nativeQuery = true)
        Optional<Slot> findByIdForUpdate(@Param("id") Long id);

        List<Slot> findByVenue_IdAndDateGreaterThanEqual(
                        Long venueId,
                        LocalDate date);

}