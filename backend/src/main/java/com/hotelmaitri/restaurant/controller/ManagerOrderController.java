package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.dto.OrderDtos;
import com.hotelmaitri.restaurant.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/manager/orders")
@PreAuthorize("hasRole('MANAGER')")
public class ManagerOrderController {

    private final OrderService orderService;

    public ManagerOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping("/recent")
    public List<OrderDtos.OrderResponse> getRecent() {
        return orderService.getRecentOrders();
    }

    @GetMapping("/active")
    public List<OrderDtos.OrderResponse> getActive() {
        return orderService.getActiveSessionOrders();
    }

    @GetMapping("/session/{sessionId}")
    public List<OrderDtos.OrderResponse> getBySession(@PathVariable Long sessionId) {
        return orderService.getOrdersForSession(sessionId);
    }

    @PatchMapping("/{orderId}/status")
    public OrderDtos.OrderResponse updateStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody OrderDtos.UpdateOrderStatusRequest req,
            Authentication auth) {
        return orderService.updateStatus(orderId, req.status(), auth.getName(), false);
    }
}
