package com.example.backend.repository;

import com.example.backend.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository
        extends JpaRepository<Payment, Long> {

    Optional<Payment> findByBooking_Id(Long bookingId);

    List<Payment>
        findByBooking_Player_IdOrderByPaidAtDesc(
            Long playerId);

    List<Payment> findAllByOrderByPaidAtDesc();
}