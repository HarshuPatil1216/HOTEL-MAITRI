package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.domain.enums.OrderStatus;
import com.hotelmaitri.restaurant.dto.OrderDtos;
import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.service.MenuService;
import com.hotelmaitri.restaurant.service.OrderService;
import com.hotelmaitri.restaurant.service.TableSessionService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/waiter")
@PreAuthorize("hasAnyRole('WAITER', 'MANAGER')")
public class WaiterController {

    private final TableSessionService tableSessionService;
    private final MenuService menuService;
    private final OrderService orderService;

    public WaiterController(
            TableSessionService tableSessionService,
            MenuService menuService,
            OrderService orderService) {
        this.tableSessionService = tableSessionService;
        this.menuService = menuService;
        this.orderService = orderService;
    }

    @GetMapping("/tables")
    public List<RestaurantDtos.TableResponse> getTables() {
        return tableSessionService.getAllTables(false);
    }

    @GetMapping("/menu")
    public Map<String, Object> getMenu() {
        return Map.of(
                "categories", menuService.getCategories(true),
                "items", menuService.getMenuItems(true)
        );
    }

    @GetMapping("/orders")
    public List<OrderDtos.OrderResponse> getActiveOrders() {
        return orderService.getActiveSessionOrders();
    }

    @PostMapping("/orders")
    public OrderDtos.OrderResponse placeWaiterOrder(
            @Valid @RequestBody OrderDtos.PlaceWaiterOrderRequest request,
            Authentication authentication) {
        return orderService.placeWaiterOrder(request, authentication.getName());
    }

    @PatchMapping("/orders/{orderId}/serve")
    public OrderDtos.OrderResponse markServed(@PathVariable Long orderId, Authentication authentication) {
        return orderService.updateStatus(orderId, OrderStatus.SERVED, authentication.getName(), true);
    }
}
