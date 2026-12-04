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
        String eventType = switch (order.status()) {
            case READY -> "ORDER_READY";
            case COMPLETED -> "ORDER_COMPLETED";
            default -> "ORDER_STATUS_UPDATED";
        };
        String tts = switch (order.status()) {
            case READY -> "टेबल नंबर " + toDevanagariDigits(order.tableNumber())
                    + " ची ऑर्डर तयार आहे.";
            case COMPLETED -> "टेबल नंबर " + toDevanagariDigits(order.tableNumber())
                    + " ची ऑर्डर पूर्ण झाली आहे.";
            default -> null;
        };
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
        String itemsPhrase = joinMarathiItems(items);
        return "टेबल नंबर " + toDevanagariDigits(order.tableNumber())
                + " साठी नवीन ऑर्डर आली आहे. " + itemsPhrase + " तयार करा.";
    }

    private String joinMarathiItems(List<OrderDtos.OrderItemResponse> items) {
        List<String> parts = items.stream()
                .map(i -> {
                    String itemLabel = (i.itemNameMr() != null && !i.itemNameMr().isBlank())
                            ? i.itemNameMr()
                            : i.itemName();
                    return marathiNumberWord(i.quantity()) + " " + itemLabel;
                })
                .toList();
        if (parts.isEmpty()) return "";
        if (parts.size() == 1) return parts.get(0);
        if (parts.size() == 2) return parts.get(0) + " आणि " + parts.get(1);
        return String.join(", ", parts.subList(0, parts.size() - 1)) + " आणि " + parts.get(parts.size() - 1);
    }

    private String marathiNumberWord(int n) {
        return switch (n) {
            case 1 -> "एक";
            case 2 -> "दोन";
            case 3 -> "तीन";
            case 4 -> "चार";
            case 5 -> "पाच";
            case 6 -> "सहा";
            case 7 -> "सात";
            case 8 -> "आठ";
            case 9 -> "नऊ";
            case 10 -> "दहा";
            default -> toDevanagariDigits(n);
        };
    }

    private String toDevanagariDigits(Integer number) {
        if (number == null) return "";
        String s = String.valueOf(number);
        StringBuilder sb = new StringBuilder(s.length());
        for (char ch : s.toCharArray()) {
            if (ch >= '0' && ch <= '9') {
                sb.append((char) ('\u0966' + (ch - '0')));
            } else {
                sb.append(ch);
            }
        }
        return sb.toString();
    }
}
