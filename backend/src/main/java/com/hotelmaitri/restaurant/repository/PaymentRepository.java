package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByBill_IdOrderByPaidAtAsc(Long billId);
    List<Payment> findByPaidAtBetweenOrderByPaidAtDesc(Instant start, Instant end);
}
