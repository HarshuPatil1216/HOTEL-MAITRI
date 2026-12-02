package com.hotelmaitri.restaurant.dto;

import com.hotelmaitri.restaurant.domain.enums.BillStatus;
import com.hotelmaitri.restaurant.domain.enums.GatewayStatus;
import com.hotelmaitri.restaurant.domain.enums.PaymentMethod;
import com.hotelmaitri.restaurant.domain.enums.PaymentStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class BillingDtos {
    private BillingDtos() {}

    public record GenerateBillRequest(
            @NotNull Long sessionId,
            String offerCode,
            @DecimalMin("0.00") BigDecimal manualDiscountAmount
    ) {}

    public record RecordPaymentRequest(
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            @NotNull PaymentMethod paymentMethod,
            String customMethodLabel,
            String referenceNumber,
            String notes
    ) {}

    public record BillItemResponse(
            Long id,
            Long orderId,
            String orderNumber,
            String itemName,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal
    ) {}

    public record PaymentResponse(
            Long id,
            BigDecimal amount,
            PaymentMethod paymentMethod,
            String customMethodLabel,
            String referenceNumber,
            String gatewayProvider,
            GatewayStatus gatewayStatus,
            String recordedByUsername,
            Instant paidAt,
            String notes
    ) {}

    public record BillResponse(
            Long id,
            String billNumber,
            Long sessionId,
            String sessionCode,
            Long tableId,
            Integer tableNumber,
            String tableDisplayName,
            BigDecimal subtotal,
            BigDecimal discountAmount,
            String appliedOfferCode,
            BigDecimal gstPercentage,
            BigDecimal gstAmount,
            BigDecimal grandTotal,
            BigDecimal totalPaid,
            BigDecimal balanceDue,
            PaymentStatus paymentStatus,
            BillStatus billStatus,
            String generatedBy,
            String closedBy,
            Instant generatedAt,
            Instant closedAt,
            List<BillItemResponse> items,
            List<PaymentResponse> payments
    ) {}
}
