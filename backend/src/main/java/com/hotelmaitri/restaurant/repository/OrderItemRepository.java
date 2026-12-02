package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
}
