package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.TableSession;
import com.hotelmaitri.restaurant.domain.enums.SessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface TableSessionRepository extends JpaRepository<TableSession, Long> {
    Optional<TableSession> findFirstByTable_IdAndStatusOrderByOpenedAtDesc(Long tableId, SessionStatus status);
    Optional<TableSession> findBySessionCode(String sessionCode);
    List<TableSession> findByStatus(SessionStatus status);
    List<TableSession> findByOpenedAtBetween(Instant start, Instant end);
}
