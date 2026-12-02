package com.hotelmaitri.restaurant.dto;

import java.math.BigDecimal;
import java.util.List;

public final class AnalyticsDtos {
    private AnalyticsDtos() {}

    public record DashboardSummary(
            BigDecimal todayRevenue,
            BigDecimal totalSales,
            long totalOrders,
            long activeOrders,
            long pendingOrders,
            long preparingOrders,
            long readyOrders,
            long totalTables,
            long availableTables,
            long occupiedTables,
            BigDecimal averageOrderValue
    ) {}

    public record TimeSeriesPoint(
            String label,
            BigDecimal revenue,
            long orders
    ) {}

    public record NameValuePoint(
            String name,
            long count,
            BigDecimal amount
    ) {}

    public record HourPoint(
            int hour,
            String label,
            long orders,
            BigDecimal revenue
    ) {}

    public record TablePerformancePoint(
            Integer tableNumber,
            String displayName,
            long sessionCount,
            double avgOccupancyMinutes,
            BigDecimal revenue
    ) {}

    public record FinancialSummary(
            BigDecimal totalRevenue,
            BigDecimal previousPeriodRevenue,
            double revenueGrowthPercent,
            BigDecimal totalDiscounts,
            BigDecimal gstCollected,
            BigDecimal averageOrderValue,
            BigDecimal cashPayments,
            BigDecimal upiPayments,
            BigDecimal cardPayments,
            BigDecimal otherPayments,
            BigDecimal pendingPayments,
            long totalOrders,
            long qrOrders,
            long waiterOrders,
            long completedOrders,
            long pendingOrders
    ) {}

    public record FullAnalyticsResponse(
            String rangeLabel,
            String startDate,
            String endDate,
            FinancialSummary financial,
            List<TimeSeriesPoint> revenueTrend,
            List<NameValuePoint> topSellingItems,
            List<NameValuePoint> leastSellingItems,
            List<NameValuePoint> categorySales,
            List<HourPoint> peakHours,
            List<TablePerformancePoint> tableAnalytics
    ) {}
}
