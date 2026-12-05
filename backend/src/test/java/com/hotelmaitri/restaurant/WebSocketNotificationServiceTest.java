package com.hotelmaitri.restaurant;

import com.hotelmaitri.restaurant.domain.enums.OrderSource;
import com.hotelmaitri.restaurant.domain.enums.OrderStatus;
import com.hotelmaitri.restaurant.domain.enums.PortionSize;
import com.hotelmaitri.restaurant.dto.OrderDtos;
import com.hotelmaitri.restaurant.service.WebSocketNotificationService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class WebSocketNotificationServiceTest {

    @Test
    void buildsNaturalMarathiAnnouncementForNewOrder() {
        SimpMessagingTemplate template = mock(SimpMessagingTemplate.class);
        WebSocketNotificationService service = new WebSocketNotificationService(template);

        OrderDtos.OrderResponse order = new OrderDtos.OrderResponse(
                10L, "ORD-261204-ABC12", 5L, 5, "Table 5",
                1L, "SES-5-XYZ", OrderSource.QR, null, OrderStatus.NEW, null,
                new BigDecimal("540.00"),
                List.of(
                        new OrderDtos.OrderItemResponse(1L, 1L, "Paneer Masala", "पनीर मसाला", PortionSize.FULL, new BigDecimal("250.00"), 2, new BigDecimal("500.00"), null),
                        new OrderDtos.OrderItemResponse(2L, 2L, "Roti", "रोटी", PortionSize.FULL, new BigDecimal("40.00"), 1, new BigDecimal("40.00"), null)
                ),
                Instant.now(), null, null, null, null, null
        );

        service.notifyOrderCreated(order, "tok-5");

        ArgumentCaptor<OrderDtos.WebSocketEvent> captor = ArgumentCaptor.forClass(OrderDtos.WebSocketEvent.class);
        verify(template).convertAndSend(eq("/topic/kds"), captor.capture());
        verify(template).convertAndSend(eq("/topic/waiter"), any(OrderDtos.WebSocketEvent.class));
        verify(template).convertAndSend(eq("/topic/manager"), any(OrderDtos.WebSocketEvent.class));
        verify(template).convertAndSend(eq("/topic/table/tok-5"), any(OrderDtos.WebSocketEvent.class));

        assertThat(captor.getValue().announcementText())
                .isEqualTo("टेबल नंबर ५ साठी नवीन ऑर्डर आली आहे. दोन पनीर मसाला आणि एक रोटी तयार करा.");
    }

    @Test
    void emitsOrderCompletedEventWhenChefMarksOrderCompleted() {
        SimpMessagingTemplate template = mock(SimpMessagingTemplate.class);
        WebSocketNotificationService service = new WebSocketNotificationService(template);

        OrderDtos.OrderResponse completedOrder = new OrderDtos.OrderResponse(
                10L, "ORD-261204-ABC12", 5L, 5, "Table 5",
                1L, "SES-5-XYZ", OrderSource.QR, null, OrderStatus.COMPLETED, null,
                new BigDecimal("540.00"), List.of(),
                Instant.now(), Instant.now(), Instant.now(), Instant.now(), Instant.now(), null
        );

        service.notifyOrderStatusChanged(completedOrder, "tok-5");

        ArgumentCaptor<OrderDtos.WebSocketEvent> captor = ArgumentCaptor.forClass(OrderDtos.WebSocketEvent.class);
        verify(template).convertAndSend(eq("/topic/table/tok-5"), captor.capture());
        assertThat(captor.getValue().eventType()).isEqualTo("ORDER_COMPLETED");
        assertThat(captor.getValue().announcementText()).contains("टेबल नंबर ५");
    }
}
