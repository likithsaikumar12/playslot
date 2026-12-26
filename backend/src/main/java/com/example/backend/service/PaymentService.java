package com.example.backend.service;

import com.example.backend.dto.PaymentRequest;
import com.example.backend.dto.PaymentResponse;

import com.example.backend.entity.Booking;
import com.example.backend.entity.Payment;
import com.example.backend.entity.Slot;
import com.example.backend.entity.User;
import com.example.backend.entity.Venue;

import com.example.backend.enums.BookingStatus;
import com.example.backend.enums.PaymentStatus;
import com.example.backend.enums.SlotStatus;
import com.example.backend.enums.Role;

import com.example.backend.repository.BookingRepository;
import com.example.backend.repository.PaymentRepository;
import com.example.backend.repository.SlotRepository;
import com.example.backend.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final SlotRepository slotRepository;
    private final UserRepository userRepository;

    @Value("${app.payment.mock-enabled:false}")
    private boolean mockEnabled;

    private static final ZoneId ZONE =
            ZoneId.of("Asia/Kolkata");

    public PaymentService(
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            SlotRepository slotRepository,
            UserRepository userRepository) {

        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.slotRepository = slotRepository;
        this.userRepository = userRepository;
    }

    // 1. Process mock payment

    public PaymentResponse processPayment(
            PaymentRequest request, String email) {

        if (!mockEnabled) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Mock payments are disabled");
        }

        User player = userRepository.findByEmail(email)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"));

        if (player.getRole() != Role.PLAYER
                || !player.isEnabled()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Active player required");
        }

        Booking booking = bookingRepository
                .findByIdForUpdate(request.bookingId())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"));

        if (!booking.getPlayer().getId()
                .equals(player.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This is not your booking");
        }

        if (paymentRepository
                .findByBooking_Id(booking.getId())
                .isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment already processed");
        }

        if (booking.getStatus()
                != BookingStatus.PENDING_PAYMENT) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Booking is not pending payment");
        }

        Slot slot = slotRepository
                .findByIdForUpdate(
                    booking.getSlot().getId())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Slot not found"));

        if (slot.getStatus() != SlotStatus.RESERVED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Slot is not reserved");
        }

        LocalDateTime now = LocalDateTime.now(ZONE);

        if (!now.isBefore(
                booking.getBookedAt().plusMinutes(10))
                || !now.isBefore(LocalDateTime.of(
                    slot.getDate(), slot.getStartTime()))) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Reservation has expired");
        }

        Venue venue = slot.getVenue();

        if (!venue.isActive()
                || !venue.getOwner().isEnabled()
                || !venue.getOwner().isApproved()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Venue is not available");
        }

        Payment payment = new Payment();

        payment.setBooking(booking);

        payment.setTransactionId(
                "MOCK_" + UUID.randomUUID());

        payment.setAmount(booking.getTotalAmount());

        payment.setPaymentMethod(
                request.paymentMethod());

        payment.setPaidAt(now);

        if (Boolean.TRUE.equals(
                request.simulateSuccess())) {

            payment.setStatus(PaymentStatus.SUCCESS);

            booking.setStatus(
                    BookingStatus.CONFIRMED);

            slot.setStatus(SlotStatus.BOOKED);

        } else {

            payment.setStatus(PaymentStatus.FAILED);

            booking.setStatus(
                    BookingStatus.CANCELLED);

            slot.setStatus(SlotStatus.AVAILABLE);
        }

        bookingRepository.save(booking);
        slotRepository.save(slot);

        return mapToResponse(
                paymentRepository.save(payment));
    }

    // 2. Player payment history

    public List<PaymentResponse> getMyPayments(
            String email) {

        User player = userRepository.findByEmail(email)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"));

        return paymentRepository
                .findByBooking_Player_IdOrderByPaidAtDesc(
                    player.getId())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // 3. Admin payment history

    public List<PaymentResponse> getAllPayments() {

        return paymentRepository
                .findAllByOrderByPaidAtDesc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Convert entity to response

    private PaymentResponse mapToResponse(
            Payment payment) {

        return new PaymentResponse(
                payment.getId(),
                payment.getBooking().getId(),
                payment.getTransactionId(),
                payment.getAmount(),
                payment.getPaymentMethod(),
                payment.getStatus(),
                payment.getBooking().getStatus(),
                payment.getPaidAt()
        );
    }
}