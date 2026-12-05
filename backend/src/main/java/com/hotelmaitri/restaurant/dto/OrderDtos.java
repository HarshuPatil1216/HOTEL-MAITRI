package com.hotelmaitri.restaurant.dto;

import com.hotelmaitri.restaurant.domain.enums.OrderSource;
import com.hotelmaitri.restaurant.domain.enums.OrderStatus;
import com.hotelmaitri.restaurant.domain.enums.PortionSize;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {}

    public record OrderItemInput(
            @NotNull Long menuItemId,
            @NotNull @Min(1) @Max(50) Integer quantity,
            String notes,
            PortionSize portion
    ) {}

    public record PlaceQrOrderRequest(
            @NotBlank String qrToken,
            @NotEmpty @Valid List<OrderItemInput> items,
            String specialInstructions,
            String idempotencyKey,
            String customerPhone
    ) {}

    public record PlaceWaiterOrderRequest(
            @NotNull Long tableId,
            @NotEmpty @Valid List<OrderItemInput> items,
            String specialInstructions,
            String idempotencyKey
    ) {}

    public record UpdateOrderStatusRequest(
            @NotNull OrderStatus status
    ) {}

    public record OrderItemResponse(
            Long id,
            Long menuItemId,
            String itemName,
            String itemNameMr,
            PortionSize portion,
            BigDecimal unitPrice,
            Integer quantity,
            BigDecimal lineTotal,
            String notes
    ) {}

    public record OrderResponse(
            Long id,
            String orderNumber,
            Long tableId,
            Integer tableNumber,
            String tableDisplayName,
            Long sessionId,
            String sessionCode,
            OrderSource source,
            String waiterName,
            OrderStatus status,
            String specialInstructions,
            BigDecimal subtotalAmount,
            List<OrderItemResponse> items,
            Instant createdAt,
            Instant acceptedAt,
            Instant preparingAt,
            Instant readyAt,
            Instant completedAt,
            Instant servedAt
    ) {}

    public record WebSocketEvent(
            String eventType,
            OrderResponse order,
            Long tableId,
            Integer tableNumber,
            String announcementText,
            Instant timestamp
    ) {}
}
