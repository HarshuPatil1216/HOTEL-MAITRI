package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.Bill;
import com.hotelmaitri.restaurant.domain.enums.BillStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface BillRepository extends JpaRepository<Bill, Long> {
    Optional<Bill> findBySession_Id(Long sessionId);
    List<Bill> findByBillStatusOrderByGeneratedAtDesc(BillStatus billStatus);
    List<Bill> findByGeneratedAtBetweenOrderByGeneratedAtDesc(Instant start, Instant end);
    List<Bill> findAllByOrderByGeneratedAtDesc();
}
