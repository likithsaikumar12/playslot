package com.example.backend.service;

import com.example.backend.dto.BookingRequest;
import com.example.backend.dto.BookingResponse;
import com.example.backend.entity.Booking;
import com.example.backend.entity.Slot;
import com.example.backend.entity.User;
import com.example.backend.entity.Venue;
import com.example.backend.enums.BookingStatus;
import com.example.backend.enums.SlotStatus;
import com.example.backend.enums.Role;

import com.example.backend.repository.BookingRepository;
import com.example.backend.repository.SlotRepository;
import com.example.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import com.example.backend.repository.PaymentRepository;
import com.example.backend.enums.PaymentStatus;

@Service
@Transactional
public class BookingService {

        private final BookingRepository bookingRepository;
        private final SlotRepository slotRepository;
        private final UserRepository userRepository;
        private final PaymentRepository paymentRepository;

        private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

        public BookingService(
                        BookingRepository bookingRepository,
                        SlotRepository slotRepository,
                        UserRepository userRepository,
                        PaymentRepository paymentRepository) {

                this.bookingRepository = bookingRepository;
                this.slotRepository = slotRepository;
                this.userRepository = userRepository;
                this.paymentRepository = paymentRepository;
        }

        // 1. Create booking

        public BookingResponse createBooking(
                        BookingRequest request, String email) {

                User player = findUser(email);

                if (player.getRole() != Role.PLAYER
                                || !player.isEnabled()) {

                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Only active players can book");
                }

                Slot slot = slotRepository
                                .findByIdForUpdate(request.slotId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Slot not found"));

                if (slot.getStatus() != SlotStatus.AVAILABLE) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Slot is not available");
                }

                Venue venue = slot.getVenue();

                if (!venue.isActive()
                                || !venue.getOwner().isEnabled()
                                || !venue.getOwner().isApproved()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Venue is not available");
                }

                if (!LocalDateTime.of(
                                slot.getDate(), slot.getStartTime())
                                .isAfter(LocalDateTime.now(ZONE))) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Slot has expired");
                }

                Booking booking = new Booking();

                booking.setPlayer(player);
                booking.setSlot(slot);
                booking.setTotalAmount(slot.getPrice());
                booking.setStatus(BookingStatus.PENDING_PAYMENT);
                booking.setBookedAt(LocalDateTime.now(ZONE));

                slot.setStatus(SlotStatus.RESERVED);

                slotRepository.save(slot);

                return mapToResponse(
                                bookingRepository.save(booking));
        }

        // 2. Player booking history

        public List<BookingResponse> getMyBookings(
                        String email) {

                User player = findUser(email);

                return bookingRepository
                                .findByPlayer_IdOrderByBookedAtDesc(
                                                player.getId())
                                .stream()
                                .map(this::mapToResponse)
                                .toList();
        }

        // 3. Cancel booking

        public BookingResponse cancelBooking(
                        Long id, String email) {

                Booking booking = bookingRepository
                                .findByIdForUpdate(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Booking not found"));

                if (!booking.getPlayer().getEmail()
                                .equals(email)) {

                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "This is not your booking");
                }

                if (booking.getStatus() != BookingStatus.CONFIRMED
                                && booking.getStatus() != BookingStatus.PENDING_PAYMENT) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Booking cannot be cancelled");
                }

                Slot slot = slotRepository
                                .findByIdForUpdate(
                                                booking.getSlot().getId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Slot not found"));

                if (!LocalDateTime.of(
                                slot.getDate(), slot.getStartTime())
                                .isAfter(LocalDateTime.now(ZONE))) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Booking time has already started");
                }

                paymentRepository
                                .findByBooking_Id(booking.getId())
                                .ifPresent(payment -> {

                                        if (payment.getStatus() == PaymentStatus.SUCCESS) {

                                                payment.setStatus(
                                                                PaymentStatus.REFUNDED);

                                                paymentRepository.save(payment);
                                        }
                                });

                booking.setStatus(BookingStatus.CANCELLED);
                slot.setStatus(SlotStatus.AVAILABLE);

                slotRepository.save(slot);

                return mapToResponse(
                                bookingRepository.save(booking));
        }

        // 4. Owner booking history

        public List<BookingResponse> getOwnerBookings(
                        String email) {

                User owner = findUser(email);

                if (owner.getRole() != Role.OWNER
                                || !owner.isEnabled()
                                || !owner.isApproved()) {

                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Approved owner required");
                }

                return bookingRepository
                                .findBySlot_Venue_Owner_IdOrderByBookedAtDesc(
                                                owner.getId())
                                .stream()
                                .map(this::mapToResponse)
                                .toList();
        }

        // 5. Admin view all bookings

        public List<BookingResponse> getAllBookings() {

                return bookingRepository
                                .findAllByOrderByBookedAtDesc()
                                .stream()
                                .map(this::mapToResponse)
                                .toList();
        }

        // Find user

        private User findUser(String email) {

                return userRepository.findByEmail(email)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.UNAUTHORIZED,
                                                "User not found"));
        }

        // Convert entity to response DTO

        private BookingResponse mapToResponse(
                        Booking booking) {

                Slot slot = booking.getSlot();

                return new BookingResponse(
                                booking.getId(),
                                booking.getPlayer().getId(),
                                booking.getPlayer().getFullName(),
                                slot.getVenue().getId(),
                                slot.getVenue().getName(),
                                slot.getId(),
                                slot.getDate(),
                                slot.getStartTime(),
                                slot.getEndTime(),
                                booking.getTotalAmount(),
                                booking.getStatus(),
                                booking.getBookedAt());
        }

        public void expireBooking(Long id) {

                Booking booking = bookingRepository
                                .findByIdForUpdate(id)
                                .orElse(null);

                if (booking == null
                                || booking.getStatus() != BookingStatus.PENDING_PAYMENT) {
                        return;
                }

                Slot slot = slotRepository
                                .findByIdForUpdate(
                                                booking.getSlot().getId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Slot not found"));

                LocalDateTime now = LocalDateTime.now(ZONE);

                boolean expired = !now.isBefore(
                                booking.getBookedAt().plusMinutes(10))
                                || !now.isBefore(LocalDateTime.of(
                                                slot.getDate(), slot.getStartTime()));

                if (!expired) {
                        return;
                }

                booking.setStatus(BookingStatus.EXPIRED);

                if (slot.getStatus() == SlotStatus.RESERVED) {

                        slot.setStatus(SlotStatus.AVAILABLE);

                        slotRepository.save(slot);
                }

                bookingRepository.save(booking);
        }
}