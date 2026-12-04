package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.domain.entity.RestaurantTable;
import com.hotelmaitri.restaurant.domain.entity.TableSession;
import com.hotelmaitri.restaurant.domain.enums.SessionStatus;
import com.hotelmaitri.restaurant.dto.BillingDtos;
import com.hotelmaitri.restaurant.dto.OrderDtos;
import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.repository.TableSessionRepository;
import com.hotelmaitri.restaurant.service.*;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/public")
public class PublicCustomerController {

    private final RestaurantSettingsService settingsService;
    private final TableSessionService tableSessionService;
    private final TableSessionRepository sessionRepository;
    private final MenuService menuService;
    private final OfferService offerService;
    private final OrderService orderService;
    private final BillingService billingService;
    private final FeedbackService feedbackService;

    public PublicCustomerController(
            RestaurantSettingsService settingsService,
            TableSessionService tableSessionService,
            TableSessionRepository sessionRepository,
            MenuService menuService,
            OfferService offerService,
            OrderService orderService,
            BillingService billingService,
            FeedbackService feedbackService) {
        this.settingsService = settingsService;
        this.tableSessionService = tableSessionService;
        this.sessionRepository = sessionRepository;
        this.menuService = menuService;
        this.offerService = offerService;
        this.orderService = orderService;
        this.billingService = billingService;
        this.feedbackService = feedbackService;
    }

    @GetMapping("/restaurant")
    public RestaurantDtos.RestaurantSettingsDto getRestaurantInfo() {
        return settingsService.getSettings();
    }

    @GetMapping("/menu/{qrToken}")
    public RestaurantDtos.PublicMenuPayload getMenuForTable(@PathVariable String qrToken) {
        RestaurantTable table = tableSessionService.getTableByQrToken(qrToken);
        RestaurantDtos.TableResponse tableDto = tableSessionService.toTableResponse(table);

        Optional<TableSession> activeSession = sessionRepository
                .findFirstByTable_IdAndStatusOrderByOpenedAtDesc(table.getId(), SessionStatus.ACTIVE);

        List<OrderDtos.OrderResponse> sessionOrders = activeSession
                .map(s -> orderService.getOrdersForSession(s.getId()))
                .orElse(List.of());

        BillingDtos.BillResponse activeBill = activeSession
                .map(s -> billingService.getBillBySession(s.getId()))
                .orElse(null);

        return new RestaurantDtos.PublicMenuPayload(
                settingsService.getSettings(),
                tableDto,
                menuService.getCategories(true),
                menuService.getMenuItems(true),
                offerService.getActiveOffers(),
                sessionOrders,
                activeBill
        );
    }

    @PostMapping("/orders")
    public OrderDtos.OrderResponse placeQrOrder(@Valid @RequestBody OrderDtos.PlaceQrOrderRequest request) {
        return orderService.placeQrOrder(request);
    }

    @PostMapping("/feedback")
    public RestaurantDtos.FeedbackResponse submitFeedback(@Valid @RequestBody RestaurantDtos.FeedbackRequest request) {
        return feedbackService.submitFeedback(request);
    }

    @PostMapping("/bills/submit-payment")
    public BillingDtos.BillResponse submitOnlinePayment(@Valid @RequestBody BillingDtos.CustomerSubmitPaymentRequest request) {
        return billingService.submitCustomerOnlinePayment(request);
    }
}
