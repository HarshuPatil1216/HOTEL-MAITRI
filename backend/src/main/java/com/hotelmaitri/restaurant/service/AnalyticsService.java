package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.*;
import com.hotelmaitri.restaurant.domain.enums.*;
import com.hotelmaitri.restaurant.dto.AnalyticsDtos;
import com.hotelmaitri.restaurant.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class AnalyticsService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final BillRepository billRepository;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final RestaurantTableRepository tableRepository;
    private final TableSessionRepository sessionRepository;

    public AnalyticsService(
            BillRepository billRepository,
            OrderRepository orderRepository,
            PaymentRepository paymentRepository,
            RestaurantTableRepository tableRepository,
            TableSessionRepository sessionRepository) {
        this.billRepository = billRepository;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.tableRepository = tableRepository;
        this.sessionRepository = sessionRepository;
    }

    @Transactional(readOnly = true)
    public AnalyticsDtos.DashboardSummary getDashboardSummary() {
        LocalDate today = LocalDate.now(IST);
        Instant startOfToday = today.atStartOfDay(IST).toInstant();
        Instant endOfToday = today.plusDays(1).atStartOfDay(IST).toInstant();

        List<Bill> todayBills = billRepository.findByGeneratedAtBetweenOrderByGeneratedAtDesc(startOfToday, endOfToday);
        BigDecimal todayRevenue = todayBills.stream()
                .map(Bill::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Bill> allBills = billRepository.findAll();
        BigDecimal totalSales = allBills.stream()
                .map(Bill::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalOrders = orderRepository.count();
        long pendingOrders = orderRepository.countByStatusIn(List.of(OrderStatus.NEW, OrderStatus.ACCEPTED));
        long preparingOrders = orderRepository.countByStatus(OrderStatus.PREPARING);
        long readyOrders = orderRepository.countByStatus(OrderStatus.READY);
        long activeOrders = pendingOrders + preparingOrders + readyOrders;

        long totalTables = tableRepository.countByActiveTrue();
        long availableTables = tableRepository.countByActiveTrueAndStatus(TableStatus.AVAILABLE);
        long occupiedTables = tableRepository.countByActiveTrueAndStatus(TableStatus.OCCUPIED);

        BigDecimal aov = allBills.isEmpty()
                ? BigDecimal.ZERO
                : totalSales.divide(BigDecimal.valueOf(allBills.size()), 2, RoundingMode.HALF_UP);

        return new AnalyticsDtos.DashboardSummary(
                todayRevenue.setScale(2, RoundingMode.HALF_UP),
                totalSales.setScale(2, RoundingMode.HALF_UP),
                totalOrders,
                activeOrders,
                pendingOrders,
                preparingOrders,
                readyOrders,
                totalTables,
                availableTables,
                occupiedTables,
                aov
        );
    }

    @Transactional(readOnly = true)
    public AnalyticsDtos.FullAnalyticsResponse getAnalytics(String range, LocalDate customStart, LocalDate customEnd) {
        LocalDate today = LocalDate.now(IST);
        LocalDate startDate;
        LocalDate endDate;
        String rangeLabel = range != null ? range.toUpperCase() : "LAST_7_DAYS";

        switch (rangeLabel) {
            case "TODAY" -> { startDate = today; endDate = today; }
            case "YESTERDAY" -> { startDate = today.minusDays(1); endDate = today.minusDays(1); }
            case "LAST_30_DAYS" -> { startDate = today.minusDays(29); endDate = today; }
            case "THIS_MONTH" -> { startDate = today.withDayOfMonth(1); endDate = today; }
            case "LAST_MONTH" -> {
                LocalDate firstLastMonth = today.minusMonths(1).withDayOfMonth(1);
                startDate = firstLastMonth;
                endDate = firstLastMonth.withDayOfMonth(firstLastMonth.lengthOfMonth());
            }
            case "CUSTOM" -> {
                startDate = customStart != null ? customStart : today.minusDays(6);
                endDate = customEnd != null ? customEnd : today;
                if (endDate.isBefore(startDate)) {
                    LocalDate tmp = startDate;
                    startDate = endDate;
                    endDate = tmp;
                }
            }
            default -> {
                rangeLabel = "LAST_7_DAYS";
                startDate = today.minusDays(6);
                endDate = today;
            }
        }

        Instant startInstant = startDate.atStartOfDay(IST).toInstant();
        Instant endInstant = endDate.plusDays(1).atStartOfDay(IST).toInstant().minusMillis(1);

        long periodDays = ChronoUnit.DAYS.between(startDate, endDate) + 1;
        Instant prevStart = startDate.minusDays(periodDays).atStartOfDay(IST).toInstant();
        Instant prevEnd = startInstant.minusMillis(1);

        List<Bill> bills = billRepository.findByGeneratedAtBetweenOrderByGeneratedAtDesc(startInstant, endInstant);
        List<Bill> prevBills = billRepository.findByGeneratedAtBetweenOrderByGeneratedAtDesc(prevStart, prevEnd);
        List<Order> orders = orderRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(startInstant, endInstant);
        List<Payment> payments = paymentRepository.findByPaidAtBetweenOrderByPaidAtDesc(startInstant, endInstant);
        List<TableSession> sessions = sessionRepository.findByOpenedAtBetween(startInstant, endInstant);

        BigDecimal totalRevenue = bills.stream().map(Bill::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal prevRevenue = prevBills.stream().map(Bill::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        double growthPct = 0.0;
        if (prevRevenue.compareTo(BigDecimal.ZERO) > 0) {
            growthPct = totalRevenue.subtract(prevRevenue)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(prevRevenue, 2, RoundingMode.HALF_UP)
                    .doubleValue();
        } else if (totalRevenue.compareTo(BigDecimal.ZERO) > 0) {
            growthPct = 100.0;
        }

        BigDecimal totalDiscounts = bills.stream().map(Bill::getDiscountAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal gstCollected = bills.stream().map(Bill::getGstAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal aov = bills.isEmpty() ? BigDecimal.ZERO
                : totalRevenue.divide(BigDecimal.valueOf(bills.size()), 2, RoundingMode.HALF_UP);

        BigDecimal cashPay = sumByMethod(payments, PaymentMethod.CASH);
        BigDecimal upiPay = sumByMethod(payments, PaymentMethod.UPI);
        BigDecimal cardPay = sumByMethod(payments, PaymentMethod.CARD);
        BigDecimal otherPay = sumByMethod(payments, PaymentMethod.OTHER);

        BigDecimal totalPaidOnPeriodBills = bills.stream()
                .flatMap(b -> b.getPayments().stream())
                .filter(p -> p.getGatewayStatus() != GatewayStatus.GATEWAY_PENDING)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendingPay = totalRevenue.subtract(totalPaidOnPeriodBills).max(BigDecimal.ZERO);

        long totalOrdersCount = orders.stream().filter(o -> o.getStatus() != OrderStatus.CANCELLED).count();
        long qrOrders = orders.stream().filter(o -> o.getStatus() != OrderStatus.CANCELLED && o.getSource() == OrderSource.QR).count();
        long waiterOrders = orders.stream().filter(o -> o.getStatus() != OrderStatus.CANCELLED && o.getSource() == OrderSource.WAITER).count();
        long completedOrders = orders.stream().filter(o -> o.getStatus() == OrderStatus.COMPLETED || o.getStatus() == OrderStatus.SERVED).count();
        long pendingOrders = orders.stream().filter(o ->
                o.getStatus() == OrderStatus.NEW || o.getStatus() == OrderStatus.ACCEPTED
                        || o.getStatus() == OrderStatus.PREPARING || o.getStatus() == OrderStatus.READY).count();

        AnalyticsDtos.FinancialSummary financial = new AnalyticsDtos.FinancialSummary(
                totalRevenue, prevRevenue, growthPct, totalDiscounts, gstCollected, aov,
                cashPay, upiPay, cardPay, otherPay, pendingPay,
                totalOrdersCount, qrOrders, waiterOrders, completedOrders, pendingOrders
        );

        List<AnalyticsDtos.TimeSeriesPoint> revenueTrend = buildRevenueTrend(startDate, endDate, bills, orders);
        List<AnalyticsDtos.NameValuePoint> itemSales = aggregateItemSales(orders);
        List<AnalyticsDtos.NameValuePoint> topSelling = itemSales.stream().limit(5).toList();
        List<AnalyticsDtos.NameValuePoint> leastSelling = itemSales.size() <= 5
                ? itemSales
                : itemSales.subList(Math.max(0, itemSales.size() - 5), itemSales.size());
        List<AnalyticsDtos.NameValuePoint> categorySales = aggregateCategorySales(orders);
        List<AnalyticsDtos.HourPoint> peakHours = aggregatePeakHours(orders);
        List<AnalyticsDtos.TablePerformancePoint> tablePerf = aggregateTablePerformance(sessions, bills);

        return new AnalyticsDtos.FullAnalyticsResponse(
                rangeLabel,
                startDate.toString(),
                endDate.toString(),
                financial,
                revenueTrend,
                topSelling,
                leastSelling,
                categorySales,
                peakHours,
                tablePerf
        );
    }

    private BigDecimal sumByMethod(List<Payment> payments, PaymentMethod method) {
        return payments.stream()
                .filter(p -> p.getGatewayStatus() != GatewayStatus.GATEWAY_PENDING)
                .filter(p -> p.getPaymentMethod() == method)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private List<AnalyticsDtos.TimeSeriesPoint> buildRevenueTrend(
            LocalDate startDate, LocalDate endDate, List<Bill> bills, List<Order> orders) {
        Map<LocalDate, BigDecimal> revMap = new LinkedHashMap<>();
        Map<LocalDate, Long> ordMap = new LinkedHashMap<>();
        for (LocalDate d = startDate; !d.isAfter(endDate); d = d.plusDays(1)) {
            revMap.put(d, BigDecimal.ZERO);
            ordMap.put(d, 0L);
        }
        for (Bill b : bills) {
            LocalDate d = b.getGeneratedAt().atZone(IST).toLocalDate();
            revMap.computeIfPresent(d, (k, v) -> v.add(b.getGrandTotal()));
        }
        for (Order o : orders) {
            if (o.getStatus() == OrderStatus.CANCELLED) continue;
            LocalDate d = o.getCreatedAt().atZone(IST).toLocalDate();
            ordMap.computeIfPresent(d, (k, v) -> v + 1);
        }
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd MMM");
        List<AnalyticsDtos.TimeSeriesPoint> points = new ArrayList<>();
        for (LocalDate d : revMap.keySet()) {
            points.add(new AnalyticsDtos.TimeSeriesPoint(fmt.format(d), revMap.get(d), ordMap.get(d)));
        }
        return points;
    }

    private List<AnalyticsDtos.NameValuePoint> aggregateItemSales(List<Order> orders) {
        Map<String, long[]> countMap = new HashMap<>();
        Map<String, BigDecimal> amountMap = new HashMap<>();
        for (Order o : orders) {
            if (o.getStatus() == OrderStatus.CANCELLED) continue;
            for (OrderItem oi : o.getItems()) {
                String name = oi.getItemNameSnapshot();
                countMap.computeIfAbsent(name, k -> new long[1])[0] += oi.getQuantity();
                amountMap.merge(name, oi.getLineTotal(), BigDecimal::add);
            }
        }
        return countMap.entrySet().stream()
                .map(e -> new AnalyticsDtos.NameValuePoint(e.getKey(), e.getValue()[0], amountMap.get(e.getKey())))
                .sorted(Comparator.comparingLong(AnalyticsDtos.NameValuePoint::count).reversed())
                .toList();
    }

    private List<AnalyticsDtos.NameValuePoint> aggregateCategorySales(List<Order> orders) {
        Map<String, long[]> countMap = new HashMap<>();
        Map<String, BigDecimal> amountMap = new HashMap<>();
        for (Order o : orders) {
            if (o.getStatus() == OrderStatus.CANCELLED) continue;
            for (OrderItem oi : o.getItems()) {
                String cat = oi.getMenuItem().getCategory().getName();
                countMap.computeIfAbsent(cat, k -> new long[1])[0] += oi.getQuantity();
                amountMap.merge(cat, oi.getLineTotal(), BigDecimal::add);
            }
        }
        return countMap.entrySet().stream()
                .map(e -> new AnalyticsDtos.NameValuePoint(e.getKey(), e.getValue()[0], amountMap.get(e.getKey())))
                .sorted(Comparator.comparing(AnalyticsDtos.NameValuePoint::amount).reversed())
                .toList();
    }

    private List<AnalyticsDtos.HourPoint> aggregatePeakHours(List<Order> orders) {
        long[] counts = new long[24];
        BigDecimal[] revenues = new BigDecimal[24];
        Arrays.fill(revenues, BigDecimal.ZERO);
        for (Order o : orders) {
            if (o.getStatus() == OrderStatus.CANCELLED) continue;
            int h = o.getCreatedAt().atZone(IST).getHour();
            counts[h]++;
            revenues[h] = revenues[h].add(o.getSubtotalAmount());
        }
        List<AnalyticsDtos.HourPoint> list = new ArrayList<>();
        for (int h = 0; h < 24; h++) {
            String label = String.format("%02d:00", h);
            list.add(new AnalyticsDtos.HourPoint(h, label, counts[h], revenues[h]));
        }
        return list;
    }

    private List<AnalyticsDtos.TablePerformancePoint> aggregateTablePerformance(List<TableSession> sessions, List<Bill> bills) {
        List<RestaurantTable> tables = tableRepository.findAllByOrderByTableNumberAsc();
        Map<Long, List<TableSession>> sessionsByTable = new HashMap<>();
        for (TableSession s : sessions) {
            sessionsByTable.computeIfAbsent(s.getTable().getId(), k -> new ArrayList<>()).add(s);
        }
        Map<Long, BigDecimal> revByTable = new HashMap<>();
        for (Bill b : bills) {
            revByTable.merge(b.getTable().getId(), b.getGrandTotal(), BigDecimal::add);
        }
        List<AnalyticsDtos.TablePerformancePoint> result = new ArrayList<>();
        for (RestaurantTable t : tables) {
            List<TableSession> ts = sessionsByTable.getOrDefault(t.getId(), List.of());
            double avgMins = ts.stream()
                    .mapToLong(s -> {
                        Instant end = s.getClosedAt() != null ? s.getClosedAt() : Instant.now();
                        return Math.max(1, Duration.between(s.getOpenedAt(), end).toMinutes());
                    })
                    .average()
                    .orElse(0.0);
            result.add(new AnalyticsDtos.TablePerformancePoint(
                    t.getTableNumber(),
                    t.getDisplayName(),
                    ts.size(),
                    Math.round(avgMins * 10.0) / 10.0,
                    revByTable.getOrDefault(t.getId(), BigDecimal.ZERO)
            ));
        }
        return result;
    }
}
