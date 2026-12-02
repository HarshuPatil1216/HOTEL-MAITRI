package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.enums.OrderStatus;
import com.hotelmaitri.restaurant.dto.OrderDtos;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class WebSocketNotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    public WebSocketNotificationService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void notifyOrderCreated(OrderDtos.OrderResponse order, String qrToken) {
        String tts = buildNewOrderAnnouncement(order);
        OrderDtos.WebSocketEvent event = new OrderDtos.WebSocketEvent(
                "ORDER_CREATED", order, order.tableId(), order.tableNumber(), tts, Instant.now());
        messagingTemplate.convertAndSend("/topic/kds", event);
        messagingTemplate.convertAndSend("/topic/waiter", event);
        messagingTemplate.convertAndSend("/topic/manager", event);
        if (qrToken != null) {
            messagingTemplate.convertAndSend("/topic/table/" + qrToken, event);
        }
    }

    public void notifyOrderStatusChanged(OrderDtos.OrderResponse order, String qrToken) {
        String eventType = order.status() == OrderStatus.READY ? "ORDER_READY" : "ORDER_STATUS_UPDATED";
        String tts = order.status() == OrderStatus.READY
                ? "Order Ready for Table Number " + order.tableNumber() + ". Order " + order.orderNumber()
                : null;
        OrderDtos.WebSocketEvent event = new OrderDtos.WebSocketEvent(
                eventType, order, order.tableId(), order.tableNumber(), tts, Instant.now());
        messagingTemplate.convertAndSend("/topic/kds", event);
        messagingTemplate.convertAndSend("/topic/waiter", event);
        messagingTemplate.convertAndSend("/topic/manager", event);
        if (qrToken != null) {
            messagingTemplate.convertAndSend("/topic/table/" + qrToken, event);
        }
    }

    public void notifyTableOrBillUpdated(String eventType, Long tableId, Integer tableNumber, String qrToken) {
        OrderDtos.WebSocketEvent event = new OrderDtos.WebSocketEvent(
                eventType, null, tableId, tableNumber, null, Instant.now());
        messagingTemplate.convertAndSend("/topic/waiter", event);
        messagingTemplate.convertAndSend("/topic/manager", event);
        if (qrToken != null) {
            messagingTemplate.convertAndSend("/topic/table/" + qrToken, event);
        }
    }

    private String buildNewOrderAnnouncement(OrderDtos.OrderResponse order) {
        List<OrderDtos.OrderItemResponse> items = order.items();
        String itemsPhrase = items.stream()
                .map(i -> numberToWords(i.quantity()) + " " + i.itemName())
                .collect(Collectors.joining(" and "));
        return "New Order Received. Table Number " + order.tableNumber() + ". " + itemsPhrase + ".";
    }

    private String numberToWords(int n) {
        return switch (n) {
            case 1 -> "One";
            case 2 -> "Two";
            case 3 -> "Three";
            case 4 -> "Four";
            case 5 -> "Five";
            case 6 -> "Six";
            case 7 -> "Seven";
            case 8 -> "Eight";
            case 9 -> "Nine";
            case 10 -> "Ten";
            default -> String.valueOf(n);
        };
    }
}
