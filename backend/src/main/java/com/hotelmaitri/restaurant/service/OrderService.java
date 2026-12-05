package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.*;
import com.hotelmaitri.restaurant.domain.enums.OrderSource;
import com.hotelmaitri.restaurant.domain.enums.OrderStatus;
import com.hotelmaitri.restaurant.domain.enums.PortionSize;
import com.hotelmaitri.restaurant.dto.OrderDtos;
import com.hotelmaitri.restaurant.exception.BusinessRuleException;
import com.hotelmaitri.restaurant.exception.ResourceNotFoundException;
import com.hotelmaitri.restaurant.repository.MenuItemRepository;
import com.hotelmaitri.restaurant.repository.OrderRepository;
import com.hotelmaitri.restaurant.repository.RestaurantTableRepository;
import com.hotelmaitri.restaurant.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final RestaurantTableRepository tableRepository;
    private final MenuItemRepository menuItemRepository;
    private final UserRepository userRepository;
    private final TableSessionService tableSessionService;
    private final WebSocketNotificationService wsNotificationService;
    private final AuditLogService auditLogService;

    public OrderService(
            OrderRepository orderRepository,
            RestaurantTableRepository tableRepository,
            MenuItemRepository menuItemRepository,
            UserRepository userRepository,
            TableSessionService tableSessionService,
            WebSocketNotificationService wsNotificationService,
            AuditLogService auditLogService) {
        this.orderRepository = orderRepository;
        this.tableRepository = tableRepository;
        this.menuItemRepository = menuItemRepository;
        this.userRepository = userRepository;
        this.tableSessionService = tableSessionService;
        this.wsNotificationService = wsNotificationService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public OrderDtos.OrderResponse placeQrOrder(OrderDtos.PlaceQrOrderRequest req) {
        if (req.idempotencyKey() != null && !req.idempotencyKey().isBlank()) {
            Optional<Order> duplicate = orderRepository.findByIdempotencyKey(req.idempotencyKey().trim());
            if (duplicate.isPresent()) {
                return toDto(duplicate.get());
            }
        }
        RestaurantTable lockedTable = tableRepository.findActiveByQrTokenForUpdate(req.qrToken().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Invalid or inactive table QR code"));

        TableSession session = tableSessionService.getOrCreateActiveSession(
                lockedTable, "QR_CUSTOMER", req.customerPhone());

        return createAndSaveOrder(lockedTable, session, OrderSource.QR, null,
                req.items(), req.specialInstructions(), req.idempotencyKey());
    }

    @Transactional
    public OrderDtos.OrderResponse placeWaiterOrder(OrderDtos.PlaceWaiterOrderRequest req, String waiterUsername) {
        if (req.idempotencyKey() != null && !req.idempotencyKey().isBlank()) {
            Optional<Order> duplicate = orderRepository.findByIdempotencyKey(req.idempotencyKey().trim());
            if (duplicate.isPresent()) {
                return toDto(duplicate.get());
            }
        }
        RestaurantTable lockedTable = tableRepository.findActiveByIdForUpdate(req.tableId())
                .orElseThrow(() -> new ResourceNotFoundException("Active table not found: " + req.tableId()));

        User waiter = userRepository.findByUsernameIgnoreCase(waiterUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Staff user not found: " + waiterUsername));

        TableSession session = tableSessionService.getOrCreateActiveSession(
                lockedTable, "WAITER:" + waiter.getUsername(), null);

        OrderDtos.OrderResponse saved = createAndSaveOrder(lockedTable, session, OrderSource.WAITER, waiter,
                req.items(), req.specialInstructions(), req.idempotencyKey());

        auditLogService.log(waiterUsername, "WAITER_ORDER_PLACED", "ORDER", String.valueOf(saved.id()),
                saved.orderNumber() + " on Table #" + saved.tableNumber());
        return saved;
    }

    private OrderDtos.OrderResponse createAndSaveOrder(
            RestaurantTable table,
            TableSession session,
            OrderSource source,
            User waiter,
            List<OrderDtos.OrderItemInput> itemInputs,
            String specialInstructions,
            String idempotencyKey) {

        Order order = new Order();
        order.setOrderNumber(generateOrderNumber());
        order.setTable(table);
        order.setSession(session);
        order.setSource(source);
        order.setWaiter(waiter);
        order.setStatus(OrderStatus.NEW);
        order.setSpecialInstructions(specialInstructions);
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            order.setIdempotencyKey(idempotencyKey.trim());
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        for (OrderDtos.OrderItemInput input : itemInputs) {
            MenuItem menuItem = menuItemRepository.findById(input.menuItemId())
                    .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + input.menuItemId()));
            if (!menuItem.isAvailable()) {
                throw new BusinessRuleException("Sorry, '" + menuItem.getName() + "' is currently out of stock");
            }
            PortionSize portion = input.portion() != null ? input.portion() : PortionSize.FULL;
            BigDecimal unitPrice;
            String nameEn = menuItem.getName();
            String nameMr = menuItem.getNameMr();
            if (portion == PortionSize.HALF) {
                if (menuItem.getHalfPrice() == null) {
                    throw new BusinessRuleException("Second option price is not available for '" + menuItem.getName() + "'");
                }
                unitPrice = menuItem.getHalfPrice();
                String customHalf = menuItem.getHalfOptionLabel();
                if (customHalf != null && !customHalf.isBlank()) {
                    nameEn = nameEn + " (" + customHalf + ")";
                    if (nameMr != null && !nameMr.isBlank()) {
                        nameMr = nameMr + " (" + customHalf + ")";
                    }
                } else {
                    nameEn = nameEn + " (Half)";
                    if (nameMr != null && !nameMr.isBlank()) {
                        nameMr = nameMr + " (हाफ)";
                    }
                }
            } else {
                unitPrice = menuItem.getPrice();
                if (menuItem.getHalfPrice() != null) {
                    String customFull = menuItem.getFullOptionLabel();
                    if (customFull != null && !customFull.isBlank()) {
                        nameEn = nameEn + " (" + customFull + ")";
                        if (nameMr != null && !nameMr.isBlank()) {
                            nameMr = nameMr + " (" + customFull + ")";
                        }
                    } else {
                        nameEn = nameEn + " (Full)";
                        if (nameMr != null && !nameMr.isBlank()) {
                            nameMr = nameMr + " (फुल)";
                        }
                    }
                }
            }
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(input.quantity()));
            OrderItem oi = new OrderItem();
            oi.setMenuItem(menuItem);
            oi.setItemNameSnapshot(nameEn);
            oi.setItemNameMrSnapshot(nameMr);
            oi.setPortionSize(portion);
            oi.setUnitPrice(unitPrice);
            oi.setQuantity(input.quantity());
            oi.setLineTotal(lineTotal);
            oi.setNotes(input.notes());
            order.addItem(oi);
            subtotal = subtotal.add(lineTotal);
        }
        order.setSubtotalAmount(subtotal);

        Order saved = orderRepository.save(order);
        OrderDtos.OrderResponse dto = toDto(saved);
        wsNotificationService.notifyOrderCreated(dto, table.getQrToken());
        return dto;
    }

    @Transactional(readOnly = true)
    public List<OrderDtos.OrderResponse> getKdsOrders() {
        List<OrderStatus> activeStatuses = List.of(
                OrderStatus.NEW, OrderStatus.ACCEPTED, OrderStatus.PREPARING, OrderStatus.READY);
        return orderRepository.findByStatusInOrderByCreatedAtAsc(activeStatuses)
                .stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDtos.OrderResponse> getActiveSessionOrders() {
        return orderRepository.findAllActiveSessionOrders().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDtos.OrderResponse> getRecentOrders() {
        return orderRepository.findTop50ByOrderByCreatedAtDesc().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDtos.OrderResponse> getOrdersForSession(Long sessionId) {
        return orderRepository.findBySession_IdOrderByCreatedAtAsc(sessionId).stream().map(this::toDto).toList();
    }

    @Transactional
    public OrderDtos.OrderResponse updateStatus(Long orderId, OrderStatus targetStatus, String actorUsername, boolean isWaiterOnly) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        if (isWaiterOnly && targetStatus != OrderStatus.SERVED) {
            throw new BusinessRuleException("Waiters can only mark Ready orders as Served");
        }
        validateTransition(order.getStatus(), targetStatus);

        order.setStatus(targetStatus);
        Instant now = Instant.now();
        switch (targetStatus) {
            case ACCEPTED -> order.setAcceptedAt(now);
            case PREPARING -> {
                if (order.getAcceptedAt() == null) order.setAcceptedAt(now);
                order.setPreparingAt(now);
            }
            case READY -> order.setReadyAt(now);
            case COMPLETED -> {
                if (order.getAcceptedAt() == null) order.setAcceptedAt(now);
                if (order.getPreparingAt() == null) order.setPreparingAt(now);
                if (order.getReadyAt() == null) order.setReadyAt(now);
                order.setCompletedAt(now);
            }
            case SERVED -> order.setServedAt(now);
            default -> {}
        }

        Order saved = orderRepository.save(order);
        OrderDtos.OrderResponse dto = toDto(saved);
        wsNotificationService.notifyOrderStatusChanged(dto, saved.getTable().getQrToken());
        auditLogService.log(actorUsername, "ORDER_STATUS_UPDATED", "ORDER", String.valueOf(saved.getId()),
                saved.getOrderNumber() + " -> " + targetStatus);
        return dto;
    }

    private void validateTransition(OrderStatus current, OrderStatus next) {
        if (current == OrderStatus.CANCELLED || current == OrderStatus.SERVED || current == OrderStatus.COMPLETED) {
            throw new BusinessRuleException("Cannot change status of a " + current + " order");
        }
        if (current == next) {
            return;
        }
        boolean valid = switch (current) {
            case NEW -> next == OrderStatus.ACCEPTED || next == OrderStatus.PREPARING
                    || next == OrderStatus.COMPLETED || next == OrderStatus.CANCELLED;
            case ACCEPTED -> next == OrderStatus.PREPARING || next == OrderStatus.READY
                    || next == OrderStatus.COMPLETED || next == OrderStatus.CANCELLED;
            case PREPARING -> next == OrderStatus.READY || next == OrderStatus.COMPLETED || next == OrderStatus.CANCELLED;
            case READY -> next == OrderStatus.COMPLETED || next == OrderStatus.SERVED;
            default -> false;
        };
        if (!valid) {
            throw new BusinessRuleException("Invalid order status transition: " + current + " -> " + next);
        }
    }

    private String generateOrderNumber() {
        String datePart = DateTimeFormatter.ofPattern("yyMMdd").format(LocalDate.now());
        String randomPart = UUID.randomUUID().toString().replace("-", "").substring(0, 5).toUpperCase();
        return "ORD-" + datePart + "-" + randomPart;
    }

    public OrderDtos.OrderResponse toDto(Order o) {
        List<OrderDtos.OrderItemResponse> itemDtos = o.getItems().stream()
                .map(i -> new OrderDtos.OrderItemResponse(
                        i.getId(),
                        i.getMenuItem().getId(),
                        i.getItemNameSnapshot(),
                        i.getItemNameMrSnapshot(),
                        i.getPortionSize(),
                        i.getUnitPrice(),
                        i.getQuantity(),
                        i.getLineTotal(),
                        i.getNotes()
                )).toList();

        return new OrderDtos.OrderResponse(
                o.getId(),
                o.getOrderNumber(),
                o.getTable().getId(),
                o.getTable().getTableNumber(),
                o.getTable().getDisplayName(),
                o.getSession().getId(),
                o.getSession().getSessionCode(),
                o.getSource(),
                o.getWaiter() != null ? o.getWaiter().getFullName() : null,
                o.getStatus(),
                o.getSpecialInstructions(),
                o.getSubtotalAmount(),
                itemDtos,
                o.getCreatedAt(),
                o.getAcceptedAt(),
                o.getPreparingAt(),
                o.getReadyAt(),
                o.getCompletedAt(),
                o.getServedAt()
        );
    }
}
