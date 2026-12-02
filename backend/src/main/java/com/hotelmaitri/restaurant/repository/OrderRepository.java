package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.Order;
import com.hotelmaitri.restaurant.domain.enums.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    Optional<Order> findByIdempotencyKey(String idempotencyKey);
    List<Order> findBySession_IdOrderByCreatedAtAsc(Long sessionId);
    List<Order> findByStatusInOrderByCreatedAtAsc(Collection<OrderStatus> statuses);
    List<Order> findByCreatedAtBetweenOrderByCreatedAtDesc(Instant start, Instant end);
    List<Order> findTop50ByOrderByCreatedAtDesc();
    long countByStatusIn(Collection<OrderStatus> statuses);
    long countByStatus(OrderStatus status);
    long countByCreatedAtBetween(Instant start, Instant end);

    @Query("SELECT o FROM Order o WHERE o.session.status = 'ACTIVE' ORDER BY o.createdAt DESC")
    List<Order> findAllActiveSessionOrders();

    @Query("SELECT o FROM Order o WHERE o.table.id = :tableId AND o.session.status = 'ACTIVE' ORDER BY o.createdAt ASC")
    List<Order> findActiveSessionOrdersByTable(@Param("tableId") Long tableId);
}
