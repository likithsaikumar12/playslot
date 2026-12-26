package com.example.backend.repository;

import com.example.backend.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

import com.example.backend.enums.BookingStatus;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.LocalTime;

public interface BookingRepository
                extends JpaRepository<Booking, Long> {

        List<Booking> findByPlayer_IdOrderByBookedAtDesc(
                        Long playerId);

        List<Booking> findBySlot_Venue_Owner_IdOrderByBookedAtDesc(
                        Long ownerId);

        List<Booking> findAllByOrderByBookedAtDesc();

        @Query(value = "SELECT * FROM bookings WHERE id = :id FOR UPDATE", nativeQuery = true)
        Optional<Booking> findByIdForUpdate(
                        @Param("id") Long id);

        @Query("""
                        SELECT b.id FROM Booking b
                        WHERE b.status = :status
                        AND (
                            b.bookedAt <= :cutoff
                            OR b.slot.date < :today
                            OR (
                                b.slot.date = :today
                                AND b.slot.startTime <= :currentTime
                            )
                        )
                        """)
        List<Long> findExpiredReservationIds(
                        @Param("status") BookingStatus status,
                        @Param("cutoff") LocalDateTime cutoff,
                        @Param("today") LocalDate today,
                        @Param("currentTime") LocalTime currentTime);
}