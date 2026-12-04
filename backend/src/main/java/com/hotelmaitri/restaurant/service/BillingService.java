package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.*;
import com.hotelmaitri.restaurant.domain.enums.*;
import com.hotelmaitri.restaurant.dto.BillingDtos;
import com.hotelmaitri.restaurant.exception.BusinessRuleException;
import com.hotelmaitri.restaurant.exception.ResourceNotFoundException;
import com.hotelmaitri.restaurant.repository.*;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class BillingService {

    private final BillRepository billRepository;
    private final PaymentRepository paymentRepository;
    private final TableSessionRepository sessionRepository;
    private final RestaurantTableRepository tableRepository;
    private final OrderRepository orderRepository;
    private final OfferRepository offerRepository;
    private final UserRepository userRepository;
    private final LoyaltyAccountRepository loyaltyRepository;
    private final RestaurantSettingsService settingsService;
    private final WebSocketNotificationService wsNotificationService;
    private final AuditLogService auditLogService;

    public BillingService(
            BillRepository billRepository,
            PaymentRepository paymentRepository,
            TableSessionRepository sessionRepository,
            RestaurantTableRepository tableRepository,
            OrderRepository orderRepository,
            OfferRepository offerRepository,
            UserRepository userRepository,
            LoyaltyAccountRepository loyaltyRepository,
            RestaurantSettingsService settingsService,
            WebSocketNotificationService wsNotificationService,
            AuditLogService auditLogService) {
        this.billRepository = billRepository;
        this.paymentRepository = paymentRepository;
        this.sessionRepository = sessionRepository;
        this.tableRepository = tableRepository;
        this.orderRepository = orderRepository;
        this.offerRepository = offerRepository;
        this.userRepository = userRepository;
        this.loyaltyRepository = loyaltyRepository;
        this.settingsService = settingsService;
        this.wsNotificationService = wsNotificationService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public BillingDtos.BillResponse generateOrRefreshBill(BillingDtos.GenerateBillRequest req, String actorUsername) {
        TableSession session = sessionRepository.findById(req.sessionId())
                .orElseThrow(() -> new ResourceNotFoundException("Table session not found: " + req.sessionId()));

        List<Order> sessionOrders = orderRepository.findBySession_IdOrderByCreatedAtAsc(session.getId())
                .stream().filter(o -> o.getStatus() != OrderStatus.CANCELLED).toList();
        if (sessionOrders.isEmpty()) {
            throw new BusinessRuleException("Cannot generate bill: no active orders in this table session");
        }

        User manager = userRepository.findByUsernameIgnoreCase(actorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + actorUsername));

        Optional<Bill> existingOpt = billRepository.findBySession_Id(session.getId());
        if (existingOpt.isPresent() && existingOpt.get().getBillStatus() == BillStatus.CLOSED) {
            throw new BusinessRuleException("Bill is already closed for this session");
        }

        Bill bill = existingOpt.orElseGet(() -> {
            Bill b = new Bill();
            b.setBillNumber(generateBillNumber());
            b.setSession(session);
            b.setTable(session.getTable());
            b.setGeneratedByUser(manager);
            b.setBillStatus(BillStatus.OPEN);
            b.setPaymentStatus(PaymentStatus.PENDING);
            return b;
        });

        List<BillItem> billItems = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        for (Order order : sessionOrders) {
            for (OrderItem oi : order.getItems()) {
                BillItem bi = new BillItem();
                bi.setOrder(order);
                bi.setMenuItem(oi.getMenuItem());
                bi.setItemName(oi.getItemNameSnapshot());
                bi.setQuantity(oi.getQuantity());
                bi.setUnitPrice(oi.getUnitPrice());
                bi.setLineTotal(oi.getLineTotal());
                billItems.add(bi);
                subtotal = subtotal.add(oi.getLineTotal());
            }
        }
        bill.replaceItems(billItems);
        bill.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));

        // Calculate discount (offer code takes precedence if provided, else manual discount)
        BigDecimal discount = BigDecimal.ZERO;
        Offer appliedOffer = null;
        if (req.offerCode() != null && !req.offerCode().isBlank()) {
            appliedOffer = offerRepository.findByCodeIgnoreCase(req.offerCode().trim())
                    .orElseThrow(() -> new BusinessRuleException("Invalid offer code: " + req.offerCode()));
            Instant now = Instant.now();
            if (!appliedOffer.isActive() || now.isBefore(appliedOffer.getStartDate()) || now.isAfter(appliedOffer.getEndDate())) {
                throw new BusinessRuleException("Offer '" + appliedOffer.getCode() + "' is expired or inactive");
            }
            if (subtotal.compareTo(appliedOffer.getMinOrderAmount()) < 0) {
                throw new BusinessRuleException("Minimum order amount of " + appliedOffer.getMinOrderAmount() + " required for this offer");
            }
            discount = calculateOfferDiscount(appliedOffer, sessionOrders, subtotal);
        } else if (req.manualDiscountAmount() != null && req.manualDiscountAmount().compareTo(BigDecimal.ZERO) > 0) {
            discount = req.manualDiscountAmount();
        }
        if (discount.compareTo(subtotal) > 0) {
            discount = subtotal;
        }
        discount = discount.setScale(2, RoundingMode.HALF_UP);
        bill.setOffer(appliedOffer);
        bill.setDiscountAmount(discount);

        RestaurantSettings settings = settingsService.getEntity();
        BigDecimal gstPct = settings.getGstPercentage();
        BigDecimal taxableAmount = subtotal.subtract(discount);
        BigDecimal gstAmount = taxableAmount.multiply(gstPct)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal grandTotal = taxableAmount.add(gstAmount).setScale(2, RoundingMode.HALF_UP);

        bill.setGstPercentage(gstPct);
        bill.setGstAmount(gstAmount);
        bill.setGrandTotal(grandTotal);

        recomputePaymentStatus(bill);
        Bill saved = billRepository.save(bill);

        // CRITICAL BUSINESS RULE: Generating a bill must NOT mark the table AVAILABLE!
        wsNotificationService.notifyTableOrBillUpdated("BILL_GENERATED",
                session.getTable().getId(), session.getTable().getTableNumber(), session.getTable().getQrToken());
        auditLogService.log(actorUsername, "BILL_GENERATED", "BILL", String.valueOf(saved.getId()),
                saved.getBillNumber() + " Total=" + saved.getGrandTotal());

        return toDto(saved);
    }

    @Transactional
    public BillingDtos.BillResponse submitCustomerOnlinePayment(BillingDtos.CustomerSubmitPaymentRequest req) {
        RestaurantTable table = tableRepository.findByQrTokenAndActiveTrue(req.qrToken().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Invalid or inactive table QR code"));
        TableSession session = sessionRepository
                .findFirstByTable_IdAndStatusOrderByOpenedAtDesc(table.getId(), SessionStatus.ACTIVE)
                .orElseThrow(() -> new BusinessRuleException("No active dining session found for this table"));
        Bill bill = billRepository.findBySession_Id(session.getId())
                .orElseThrow(() -> new BusinessRuleException("Bill has not been generated yet. Please ask the Manager to generate your bill first."));
        if (bill.getBillStatus() == BillStatus.CLOSED) {
            throw new BusinessRuleException("This bill is already closed");
        }
        String ref = req.referenceNumber().trim();
        if (ref.length() < 4) {
            throw new BusinessRuleException("Please enter a valid UPI / transaction reference number (at least 4 characters)");
        }

        Payment payment = new Payment();
        payment.setBill(bill);
        payment.setAmount(req.amount().setScale(2, RoundingMode.HALF_UP));
        payment.setPaymentMethod(PaymentMethod.UPI);
        payment.setReferenceNumber(ref);
        payment.setNotes(req.notes());
        payment.setRecordedByUser(null);
        payment.setGatewayProvider("CUSTOMER_UPI_QR_CLAIM");
        // Security: Never auto-verify when customer enters a transaction reference; requires Manager confirmation
        payment.setGatewayStatus(GatewayStatus.GATEWAY_PENDING);

        paymentRepository.save(payment);
        bill.getPayments().add(payment);
        recomputePaymentStatus(bill);
        Bill saved = billRepository.save(bill);

        wsNotificationService.notifyTableOrBillUpdated("PAYMENT_SUBMITTED",
                table.getId(), table.getTableNumber(), table.getQrToken());
        auditLogService.log("QR_CUSTOMER", "CUSTOMER_PAYMENT_SUBMITTED", "BILL", String.valueOf(saved.getId()),
                saved.getBillNumber() + " Claimed " + payment.getAmount() + " Ref=" + ref + " (Pending Manager Verification)");
        return toDto(saved);
    }

    @Transactional
    public BillingDtos.BillResponse confirmCustomerPayment(Long billId, Long paymentId, String actorUsername) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billId));
        if (bill.getBillStatus() == BillStatus.CLOSED) {
            throw new BusinessRuleException("Bill is already closed");
        }
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found: " + paymentId));
        if (!payment.getBill().getId().equals(bill.getId())) {
            throw new BusinessRuleException("Payment does not belong to this bill");
        }
        if (payment.getGatewayStatus() != GatewayStatus.GATEWAY_PENDING) {
            throw new BusinessRuleException("Payment is already confirmed");
        }
        User manager = userRepository.findByUsernameIgnoreCase(actorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + actorUsername));

        payment.setGatewayStatus(GatewayStatus.MANUAL_RECORDED);
        payment.setVerifiedByUser(manager);
        payment.setVerifiedAt(Instant.now());
        if (payment.getRecordedByUser() == null) {
            payment.setRecordedByUser(manager);
        }
        paymentRepository.save(payment);

        recomputePaymentStatus(bill);
        Bill saved = billRepository.save(bill);

        wsNotificationService.notifyTableOrBillUpdated("PAYMENT_VERIFIED",
                bill.getTable().getId(), bill.getTable().getTableNumber(), bill.getTable().getQrToken());
        auditLogService.log(actorUsername, "PAYMENT_VERIFIED", "BILL", String.valueOf(saved.getId()),
                saved.getBillNumber() + " Verified " + payment.getAmount() + " Ref=" + payment.getReferenceNumber());
        return toDto(saved);
    }

    @Transactional
    public BillingDtos.BillResponse rejectCustomerPayment(Long billId, Long paymentId, String actorUsername) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billId));
        if (bill.getBillStatus() == BillStatus.CLOSED) {
            throw new BusinessRuleException("Bill is already closed");
        }
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found: " + paymentId));
        if (!payment.getBill().getId().equals(bill.getId())) {
            throw new BusinessRuleException("Payment does not belong to this bill");
        }
        if (payment.getGatewayStatus() != GatewayStatus.GATEWAY_PENDING) {
            throw new BusinessRuleException("Only unverified pending claims can be rejected");
        }
        String ref = payment.getReferenceNumber();
        bill.getPayments().remove(payment);
        paymentRepository.delete(payment);
        recomputePaymentStatus(bill);
        Bill saved = billRepository.save(bill);

        wsNotificationService.notifyTableOrBillUpdated("PAYMENT_REJECTED",
                bill.getTable().getId(), bill.getTable().getTableNumber(), bill.getTable().getQrToken());
        auditLogService.log(actorUsername, "PAYMENT_REJECTED", "BILL", String.valueOf(saved.getId()),
                saved.getBillNumber() + " Rejected pending claim Ref=" + ref);
        return toDto(saved);
    }

    @Transactional
    public BillingDtos.BillResponse recordPayment(Long billId, BillingDtos.RecordPaymentRequest req, String actorUsername) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billId));
        if (bill.getBillStatus() == BillStatus.CLOSED) {
            throw new BusinessRuleException("Cannot record payment on an already closed bill");
        }
        User staff = userRepository.findByUsernameIgnoreCase(actorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + actorUsername));

        Payment payment = new Payment();
        payment.setBill(bill);
        payment.setAmount(req.amount().setScale(2, RoundingMode.HALF_UP));
        payment.setPaymentMethod(req.paymentMethod());
        payment.setCustomMethodLabel(req.customMethodLabel());
        payment.setReferenceNumber(req.referenceNumber());
        payment.setNotes(req.notes());
        payment.setRecordedByUser(staff);
        payment.setVerifiedByUser(staff);
        payment.setVerifiedAt(Instant.now());
        // Important: Manual UPI/Cash/Card recording is NEVER falsely marked as automated Gateway Verified
        payment.setGatewayProvider(req.paymentMethod() == PaymentMethod.UPI ? "MANUAL_UPI_RECORD" : null);
        payment.setGatewayStatus(GatewayStatus.MANUAL_RECORDED);

        paymentRepository.save(payment);
        bill.getPayments().add(payment);
        recomputePaymentStatus(bill);
        Bill saved = billRepository.save(bill);

        wsNotificationService.notifyTableOrBillUpdated("PAYMENT_RECORDED",
                bill.getTable().getId(), bill.getTable().getTableNumber(), bill.getTable().getQrToken());
        auditLogService.log(actorUsername, "PAYMENT_RECORDED", "BILL", String.valueOf(saved.getId()),
                saved.getBillNumber() + " Paid " + payment.getAmount() + " via " + payment.getPaymentMethod());

        return toDto(saved);
    }

    @Transactional
    public BillingDtos.BillResponse closeBill(Long billId, String actorUsername) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billId));
        if (bill.getBillStatus() == BillStatus.CLOSED) {
            throw new BusinessRuleException("Bill is already closed");
        }
        recomputePaymentStatus(bill);
        if (bill.getPaymentStatus() != PaymentStatus.PAID) {
            throw new BusinessRuleException("Cannot close bill before full payment is recorded. Remaining balance must be zero.");
        }

        User manager = userRepository.findByUsernameIgnoreCase(actorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + actorUsername));

        Instant now = Instant.now();
        bill.setBillStatus(BillStatus.CLOSED);
        bill.setClosedByUser(manager);
        bill.setClosedAt(now);
        Bill savedBill = billRepository.save(bill);

        TableSession session = bill.getSession();
        session.setStatus(SessionStatus.CLOSED);
        session.setClosedAt(now);
        session.setClosedByUser(manager);
        sessionRepository.save(session);

        // Mark any remaining non-cancelled orders in this session as SERVED if still READY
        List<Order> orders = orderRepository.findBySession_IdOrderByCreatedAtAsc(session.getId());
        for (Order o : orders) {
            if (o.getStatus() == OrderStatus.READY) {
                o.setStatus(OrderStatus.SERVED);
                o.setServedAt(now);
                orderRepository.save(o);
            }
        }

        // Release table ONLY now after Payment PAID + Bill CLOSED!
        RestaurantTable table = tableRepository.findById(bill.getTable().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Table not found"));
        table.setStatus(TableStatus.AVAILABLE);
        tableRepository.save(table);

        // Future-ready loyalty accrual
        if (session.getLoyaltyCustomerPhone() != null && !session.getLoyaltyCustomerPhone().isBlank()) {
            LoyaltyAccount loyalty = loyaltyRepository.findByPhone(session.getLoyaltyCustomerPhone())
                    .orElseGet(() -> {
                        LoyaltyAccount la = new LoyaltyAccount();
                        la.setPhone(session.getLoyaltyCustomerPhone());
                        return la;
                    });
            loyalty.setTotalVisits(loyalty.getTotalVisits() + 1);
            loyalty.setTotalSpent(loyalty.getTotalSpent().add(savedBill.getGrandTotal()));
            loyalty.setPointsBalance(loyalty.getPointsBalance() + savedBill.getGrandTotal().divide(BigDecimal.TEN, 0, RoundingMode.DOWN).intValue());
            loyaltyRepository.save(loyalty);
        }

        wsNotificationService.notifyTableOrBillUpdated("BILL_CLOSED",
                table.getId(), table.getTableNumber(), table.getQrToken());
        auditLogService.log(actorUsername, "BILL_CLOSED", "BILL", String.valueOf(savedBill.getId()),
                savedBill.getBillNumber() + " closed; Table #" + table.getTableNumber() + " is now AVAILABLE");

        return toDto(savedBill);
    }

    @Transactional(readOnly = true)
    public List<BillingDtos.BillResponse> getAllBills() {
        return billRepository.findAllByOrderByGeneratedAtDesc().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public BillingDtos.BillResponse getBillById(Long id) {
        Bill bill = billRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + id));
        return toDto(bill);
    }

    @Transactional(readOnly = true)
    public BillingDtos.BillResponse getBillBySession(Long sessionId) {
        return billRepository.findBySession_Id(sessionId).map(this::toDto).orElse(null);
    }

    @Transactional(readOnly = true)
    public byte[] generateBillPdf(Long billId) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billId));
        RestaurantSettings settings = settingsService.getEntity();
        BillingDtos.BillResponse dto = toDto(bill);

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = new Font(Font.HELVETICA, 18, Font.BOLD, new Color(30, 27, 24));
            Font subFont = new Font(Font.HELVETICA, 10, Font.NORMAL, Color.DARK_GRAY);
            Font boldFont = new Font(Font.HELVETICA, 10, Font.BOLD, Color.BLACK);
            Font normalFont = new Font(Font.HELVETICA, 10, Font.NORMAL, Color.BLACK);

            Paragraph title = new Paragraph(settings.getRestaurantName(), titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            doc.add(title);

            Paragraph addr = new Paragraph(settings.getAddress() + "\nPhone: " + settings.getContactNumber()
                    + (settings.getGstNumber() != null ? "  |  GSTIN: " + settings.getGstNumber() : ""), subFont);
            addr.setAlignment(Element.ALIGN_CENTER);
            addr.setSpacingAfter(14);
            doc.add(addr);

            DateTimeFormatter dtf = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a").withZone(ZoneId.of("Asia/Kolkata"));
            Paragraph meta = new Paragraph(
                    "Bill No: " + dto.billNumber() + "    |    Table #" + dto.tableNumber()
                            + "\nDate: " + dtf.format(dto.generatedAt())
                            + "    |    Status: " + dto.billStatus() + " (" + dto.paymentStatus() + ")",
                    normalFont);
            meta.setSpacingAfter(12);
            doc.add(meta);

            PdfPTable table = new PdfPTable(new float[]{4f, 1f, 1.5f, 1.5f});
            table.setWidthPercentage(100);
            addHeaderCell(table, "Item", boldFont);
            addHeaderCell(table, "Qty", boldFont);
            addHeaderCell(table, "Price", boldFont);
            addHeaderCell(table, "Amount", boldFont);

            String cur = "INR ";
            for (BillingDtos.BillItemResponse item : dto.items()) {
                table.addCell(new Phrase(item.itemName(), normalFont));
                table.addCell(new Phrase(String.valueOf(item.quantity()), normalFont));
                table.addCell(new Phrase(cur + item.unitPrice(), normalFont));
                table.addCell(new Phrase(cur + item.lineTotal(), normalFont));
            }
            doc.add(table);

            Paragraph totals = new Paragraph();
            totals.setAlignment(Element.ALIGN_RIGHT);
            totals.setSpacingBefore(12);
            totals.add(new Phrase("Subtotal: " + cur + dto.subtotal() + "\n", normalFont));
            if (dto.discountAmount().compareTo(BigDecimal.ZERO) > 0) {
                totals.add(new Phrase("Discount: -" + cur + dto.discountAmount() + "\n", normalFont));
            }
            totals.add(new Phrase("GST (" + dto.gstPercentage() + "%): " + cur + dto.gstAmount() + "\n", normalFont));
            totals.add(new Phrase("Grand Total: " + cur + dto.grandTotal() + "\n", titleFont));
            totals.add(new Phrase("Paid: " + cur + dto.totalPaid() + "  |  Balance: " + cur + dto.balanceDue(), boldFont));
            doc.add(totals);

            Paragraph thanks = new Paragraph("\nThank you for dining with " + settings.getRestaurantName() + "!", subFont);
            thanks.setAlignment(Element.ALIGN_CENTER);
            doc.add(thanks);

            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate Bill PDF", ex);
        }
    }

    private void addHeaderCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(new Color(242, 236, 226));
        cell.setPadding(6);
        table.addCell(cell);
    }

    private BigDecimal calculateOfferDiscount(Offer offer, List<Order> orders, BigDecimal subtotal) {
        return switch (offer.getDiscountType()) {
            case PERCENTAGE -> subtotal.multiply(offer.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            case FLAT -> offer.getDiscountValue();
            case BOGO -> {
                if (offer.getApplicableItem() != null) {
                    int qty = orders.stream()
                            .flatMap(o -> o.getItems().stream())
                            .filter(oi -> oi.getMenuItem().getId().equals(offer.getApplicableItem().getId()))
                            .mapToInt(OrderItem::getQuantity).sum();
                    int freeQty = qty / 2;
                    yield offer.getApplicableItem().getPrice().multiply(BigDecimal.valueOf(freeQty));
                }
                yield BigDecimal.ZERO;
            }
        };
    }

    private void recomputePaymentStatus(Bill bill) {
        List<Payment> payments = bill.getId() != null
                ? paymentRepository.findByBill_IdOrderByPaidAtAsc(bill.getId())
                : bill.getPayments();
        // Only confirmed/verified payments count towards PAID status; GATEWAY_PENDING customer claims do NOT mark PAID
        BigDecimal paid = payments.stream()
                .filter(p -> p.getGatewayStatus() != GatewayStatus.GATEWAY_PENDING)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (paid.compareTo(BigDecimal.ZERO) <= 0) {
            bill.setPaymentStatus(PaymentStatus.PENDING);
        } else if (paid.compareTo(bill.getGrandTotal()) >= 0) {
            bill.setPaymentStatus(PaymentStatus.PAID);
        } else {
            bill.setPaymentStatus(PaymentStatus.PARTIAL);
        }
    }

    private String generateBillNumber() {
        String datePart = DateTimeFormatter.ofPattern("yyMMdd").format(LocalDate.now());
        String randomPart = UUID.randomUUID().toString().replace("-", "").substring(0, 5).toUpperCase();
        return "BILL-" + datePart + "-" + randomPart;
    }

    public BillingDtos.BillResponse toDto(Bill b) {
        List<Payment> payments = paymentRepository.findByBill_IdOrderByPaidAtAsc(b.getId());
        BigDecimal totalPaid = payments.stream()
                .filter(p -> p.getGatewayStatus() != GatewayStatus.GATEWAY_PENDING)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendingVerificationAmount = payments.stream()
                .filter(p -> p.getGatewayStatus() == GatewayStatus.GATEWAY_PENDING)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal balanceDue = b.getGrandTotal().subtract(totalPaid);
        if (balanceDue.compareTo(BigDecimal.ZERO) < 0) {
            balanceDue = BigDecimal.ZERO;
        }

        RestaurantSettings settings = settingsService.getEntity();
        String upiUri = buildUpiPaymentUri(settings, b.getBillNumber(), balanceDue);

        List<BillingDtos.BillItemResponse> itemDtos = b.getItems().stream()
                .map(bi -> new BillingDtos.BillItemResponse(
                        bi.getId(),
                        bi.getOrder().getId(),
                        bi.getOrder().getOrderNumber(),
                        bi.getItemName(),
                        bi.getQuantity(),
                        bi.getUnitPrice(),
                        bi.getLineTotal()
                )).toList();

        List<BillingDtos.PaymentResponse> paymentDtos = payments.stream()
                .map(p -> new BillingDtos.PaymentResponse(
                        p.getId(),
                        p.getAmount(),
                        p.getPaymentMethod(),
                        p.getCustomMethodLabel(),
                        p.getReferenceNumber(),
                        p.getGatewayProvider(),
                        p.getGatewayStatus(),
                        p.getRecordedByUser() != null ? p.getRecordedByUser().getUsername() : "CUSTOMER_QR",
                        p.getVerifiedByUser() != null ? p.getVerifiedByUser().getUsername() : null,
                        p.getVerifiedAt(),
                        p.getPaidAt(),
                        p.getNotes()
                )).toList();

        return new BillingDtos.BillResponse(
                b.getId(),
                b.getBillNumber(),
                b.getSession().getId(),
                b.getSession().getSessionCode(),
                b.getTable().getId(),
                b.getTable().getTableNumber(),
                b.getTable().getDisplayName(),
                b.getSubtotal(),
                b.getDiscountAmount(),
                b.getOffer() != null ? b.getOffer().getCode() : null,
                b.getGstPercentage(),
                b.getGstAmount(),
                b.getGrandTotal(),
                totalPaid,
                balanceDue,
                pendingVerificationAmount,
                upiUri,
                b.getPaymentStatus(),
                b.getBillStatus(),
                b.getGeneratedByUser().getFullName(),
                b.getClosedByUser() != null ? b.getClosedByUser().getFullName() : null,
                b.getGeneratedAt(),
                b.getClosedAt(),
                itemDtos,
                paymentDtos
        );
    }

    private String buildUpiPaymentUri(RestaurantSettings settings, String billNumber, BigDecimal balanceDue) {
        if (settings.getUpiId() == null || settings.getUpiId().isBlank()) {
            return null;
        }
        BigDecimal payable = balanceDue.compareTo(BigDecimal.ZERO) > 0 ? balanceDue : BigDecimal.ZERO;
        String pa = URLEncoder.encode(settings.getUpiId().trim(), StandardCharsets.UTF_8);
        String payeeName = settings.getUpiName() != null && !settings.getUpiName().isBlank()
                ? settings.getUpiName().trim()
                : settings.getRestaurantName();
        String pn = URLEncoder.encode(payeeName, StandardCharsets.UTF_8);
        String tn = URLEncoder.encode("Bill " + billNumber, StandardCharsets.UTF_8);
        return "upi://pay?pa=" + pa + "&pn=" + pn + "&am=" + payable.toPlainString() + "&cu=INR&tn=" + tn;
    }
}
