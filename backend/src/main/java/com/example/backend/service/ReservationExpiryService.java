package com.example.backend.service;

import com.example.backend.enums.BookingStatus;
import com.example.backend.repository.BookingRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class ReservationExpiryService {

    private final BookingRepository bookingRepository;
    private final BookingService bookingService;

    private static final Logger log =
            LoggerFactory.getLogger(
                ReservationExpiryService.class);

    public ReservationExpiryService(
            BookingRepository bookingRepository,
            BookingService bookingService) {

        this.bookingRepository = bookingRepository;
        this.bookingService = bookingService;
    }

    @Scheduled(fixedDelay = 60000)
    public void releaseExpiredReservations() {

        LocalDateTime now = LocalDateTime.now(
                ZoneId.of("Asia/Kolkata"));

        List<Long> ids = bookingRepository
                .findExpiredReservationIds(
                    BookingStatus.PENDING_PAYMENT,
                    now.minusMinutes(10),
                    now.toLocalDate(),
                    now.toLocalTime());

        for (Long id : ids) {

            try {
                bookingService.expireBooking(id);
            } catch (RuntimeException e) {
                log.error(
                    "Could not expire booking {}", id, e);
            }
        }
    }
}