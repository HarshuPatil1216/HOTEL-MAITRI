package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.Bill;
import com.hotelmaitri.restaurant.domain.entity.Order;
import com.hotelmaitri.restaurant.domain.entity.RestaurantTable;
import com.hotelmaitri.restaurant.domain.entity.TableSession;
import com.hotelmaitri.restaurant.domain.enums.OrderStatus;
import com.hotelmaitri.restaurant.domain.enums.SessionStatus;
import com.hotelmaitri.restaurant.domain.enums.TableStatus;
import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.exception.BusinessRuleException;
import com.hotelmaitri.restaurant.exception.ResourceNotFoundException;
import com.hotelmaitri.restaurant.repository.BillRepository;
import com.hotelmaitri.restaurant.repository.OrderRepository;
import com.hotelmaitri.restaurant.repository.RestaurantTableRepository;
import com.hotelmaitri.restaurant.repository.TableSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class TableSessionService {

    private final RestaurantTableRepository tableRepository;
    private final TableSessionRepository sessionRepository;
    private final OrderRepository orderRepository;
    private final BillRepository billRepository;
    private final QrCodeService qrCodeService;
    private final AuditLogService auditLogService;

    public TableSessionService(
            RestaurantTableRepository tableRepository,
            TableSessionRepository sessionRepository,
            OrderRepository orderRepository,
            BillRepository billRepository,
            QrCodeService qrCodeService,
            AuditLogService auditLogService) {
        this.tableRepository = tableRepository;
        this.sessionRepository = sessionRepository;
        this.orderRepository = orderRepository;
        this.billRepository = billRepository;
        this.qrCodeService = qrCodeService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<RestaurantDtos.TableResponse> getAllTables(boolean includeInactive) {
        List<RestaurantTable> tables = includeInactive
                ? tableRepository.findAllByOrderByTableNumberAsc()
                : tableRepository.findByActiveTrueOrderByTableNumberAsc();
        return tables.stream().map(this::toTableResponse).toList();
    }

    public RestaurantTable getTableByQrToken(String qrToken) {
        return tableRepository.findByQrTokenAndActiveTrue(qrToken)
                .orElseThrow(() -> new ResourceNotFoundException("Invalid or inactive table QR code"));
    }

    public RestaurantTable getTableById(Long id) {
        return tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Table not found: " + id));
    }

    @Transactional
    public RestaurantDtos.TableResponse createTable(RestaurantDtos.TableCreateRequest req, String actor) {
        if (tableRepository.existsByTableNumber(req.tableNumber())) {
            throw new BusinessRuleException("Table number " + req.tableNumber() + " already exists");
        }
        RestaurantTable table = new RestaurantTable();
        table.setTableNumber(req.tableNumber());
        table.setDisplayName(req.displayName().trim());
        table.setCapacity(req.capacity());
        table.setQrToken(generateQrToken(req.tableNumber()));
        table.setStatus(TableStatus.AVAILABLE);
        table.setActive(true);
        RestaurantTable saved = tableRepository.save(table);
        auditLogService.log(actor, "TABLE_CREATED", "TABLE", String.valueOf(saved.getId()),
                "Created Table #" + saved.getTableNumber());
        return toTableResponse(saved);
    }

    @Transactional
    public RestaurantDtos.TableResponse updateTable(Long id, RestaurantDtos.TableUpdateRequest req, String actor) {
        RestaurantTable table = getTableById(id);
        if (!req.active() && table.getStatus() == TableStatus.OCCUPIED) {
            throw new BusinessRuleException("Cannot deactivate an occupied table before closing its bill");
        }
        table.setDisplayName(req.displayName().trim());
        table.setCapacity(req.capacity());
        table.setActive(req.active());
        RestaurantTable saved = tableRepository.save(table);
        auditLogService.log(actor, "TABLE_UPDATED", "TABLE", String.valueOf(saved.getId()),
                "Updated Table #" + saved.getTableNumber());
        return toTableResponse(saved);
    }

    @Transactional
    public RestaurantDtos.TableResponse regenerateQrToken(Long id, String actor) {
        RestaurantTable table = getTableById(id);
        table.setQrToken(generateQrToken(table.getTableNumber()));
        RestaurantTable saved = tableRepository.save(table);
        auditLogService.log(actor, "QR_REGENERATED", "TABLE", String.valueOf(saved.getId()),
                "Regenerated QR token for Table #" + saved.getTableNumber());
        return toTableResponse(saved);
    }

    @Transactional
    public TableSession getOrCreateActiveSession(RestaurantTable lockedTable, String openedBy, String customerPhone) {
        Optional<TableSession> existing = sessionRepository
                .findFirstByTable_IdAndStatusOrderByOpenedAtDesc(lockedTable.getId(), SessionStatus.ACTIVE);
        if (existing.isPresent()) {
            TableSession session = existing.get();
            if (customerPhone != null && !customerPhone.isBlank() && session.getLoyaltyCustomerPhone() == null) {
                session.setLoyaltyCustomerPhone(customerPhone.trim());
                sessionRepository.save(session);
            }
            if (lockedTable.getStatus() != TableStatus.OCCUPIED) {
                lockedTable.setStatus(TableStatus.OCCUPIED);
                tableRepository.save(lockedTable);
            }
            return session;
        }

        TableSession session = new TableSession();
        session.setTable(lockedTable);
        session.setSessionCode("SES-" + lockedTable.getTableNumber() + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        session.setStatus(SessionStatus.ACTIVE);
        session.setOpenedBy(openedBy);
        if (customerPhone != null && !customerPhone.isBlank()) {
            session.setLoyaltyCustomerPhone(customerPhone.trim());
        }
        TableSession savedSession = sessionRepository.save(session);

        lockedTable.setStatus(TableStatus.OCCUPIED);
        tableRepository.save(lockedTable);
        return savedSession;
    }

    public RestaurantDtos.TableResponse toTableResponse(RestaurantTable table) {
        Optional<TableSession> activeSessionOpt = sessionRepository
                .findFirstByTable_IdAndStatusOrderByOpenedAtDesc(table.getId(), SessionStatus.ACTIVE);

        Long sessionId = null;
        String sessionCode = null;
        java.time.Instant occupiedSince = null;
        BigDecimal currentBillAmount = BigDecimal.ZERO;
        String paymentStatus = null;
        int activeOrderCount = 0;

        if (activeSessionOpt.isPresent()) {
            TableSession session = activeSessionOpt.get();
            sessionId = session.getId();
            sessionCode = session.getSessionCode();
            occupiedSince = session.getOpenedAt();

            List<Order> sessionOrders = orderRepository.findBySession_IdOrderByCreatedAtAsc(session.getId());
            activeOrderCount = (int) sessionOrders.stream()
                    .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                    .count();

            Optional<Bill> billOpt = billRepository.findBySession_Id(session.getId());
            if (billOpt.isPresent()) {
                Bill bill = billOpt.get();
                currentBillAmount = bill.getGrandTotal();
                paymentStatus = bill.getPaymentStatus().name();
            } else {
                currentBillAmount = sessionOrders.stream()
                        .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                        .map(Order::getSubtotalAmount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                paymentStatus = activeOrderCount > 0 ? "UNBILLED" : null;
            }
        }

        return new RestaurantDtos.TableResponse(
                table.getId(),
                table.getTableNumber(),
                table.getDisplayName(),
                table.getCapacity(),
                table.getQrToken(),
                qrCodeService.buildTableMenuUrl(table.getQrToken()),
                table.getStatus(),
                table.isActive(),
                sessionId,
                sessionCode,
                occupiedSince,
                currentBillAmount,
                paymentStatus,
                activeOrderCount
        );
    }

    private String generateQrToken(Integer tableNumber) {
        return "maitri-tbl-" + tableNumber + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }
}
