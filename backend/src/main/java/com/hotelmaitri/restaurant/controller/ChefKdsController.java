package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.dto.OrderDtos;
import com.hotelmaitri.restaurant.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/chef")
@PreAuthorize("hasAnyRole('CHEF', 'MANAGER')")
public class ChefKdsController {

    private final OrderService orderService;

    public ChefKdsController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping("/orders")
    public List<OrderDtos.OrderResponse> getKdsOrders() {
        return orderService.getKdsOrders();
    }

    @PatchMapping("/orders/{orderId}/status")
    public OrderDtos.OrderResponse updateOrderStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody OrderDtos.UpdateOrderStatusRequest request,
            Authentication authentication) {
        return orderService.updateStatus(orderId, request.status(), authentication.getName(), false);
    }
}
