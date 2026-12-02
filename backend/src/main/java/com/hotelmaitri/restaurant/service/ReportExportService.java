package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.Bill;
import com.hotelmaitri.restaurant.domain.entity.Order;
import com.hotelmaitri.restaurant.domain.entity.Payment;
import com.hotelmaitri.restaurant.domain.entity.RestaurantSettings;
import com.hotelmaitri.restaurant.dto.AnalyticsDtos;
import com.hotelmaitri.restaurant.repository.BillRepository;
import com.hotelmaitri.restaurant.repository.OrderRepository;
import com.hotelmaitri.restaurant.repository.PaymentRepository;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class ReportExportService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter DTF = DateTimeFormatter.ofPattern("dd MMM yyyy HH:mm").withZone(IST);

    private final AnalyticsService analyticsService;
    private final RestaurantSettingsService settingsService;
    private final BillRepository billRepository;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;

    public ReportExportService(
            AnalyticsService analyticsService,
            RestaurantSettingsService settingsService,
            BillRepository billRepository,
            OrderRepository orderRepository,
            PaymentRepository paymentRepository) {
        this.analyticsService = analyticsService;
        this.settingsService = settingsService;
        this.billRepository = billRepository;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional(readOnly = true)
    public byte[] exportReportPdf(String reportType, String range, LocalDate startDate, LocalDate endDate) {
        ReportData data = buildReportData(reportType, range, startDate, endDate);
        RestaurantSettings settings = settingsService.getEntity();

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4.rotate(), 28, 28, 28, 28);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = new Font(Font.HELVETICA, 16, Font.BOLD, new Color(30, 27, 24));
            Font subFont = new Font(Font.HELVETICA, 10, Font.NORMAL, Color.DARK_GRAY);
            Font headFont = new Font(Font.HELVETICA, 9, Font.BOLD, Color.BLACK);
            Font cellFont = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.BLACK);

            Paragraph header = new Paragraph(settings.getRestaurantName() + " - " + data.title, titleFont);
            header.setAlignment(Element.ALIGN_LEFT);
            doc.add(header);

            Paragraph sub = new Paragraph("Period: " + data.period + "   |   Generated: " + DTF.format(Instant.now()), subFont);
            sub.setSpacingAfter(12);
            doc.add(sub);

            PdfPTable table = new PdfPTable(data.headers.size());
            table.setWidthPercentage(100);
            for (String h : data.headers) {
                PdfPCell c = new PdfPCell(new Phrase(h, headFont));
                c.setBackgroundColor(new Color(242, 236, 226));
                c.setPadding(6);
                table.addCell(c);
            }
            for (List<String> row : data.rows) {
                for (String val : row) {
                    PdfPCell c = new PdfPCell(new Phrase(val != null ? val : "", cellFont));
                    c.setPadding(5);
                    table.addCell(c);
                }
            }
            doc.add(table);
            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate PDF report", ex);
        }
    }

    @Transactional(readOnly = true)
    public byte[] exportReportExcel(String reportType, String range, LocalDate startDate, LocalDate endDate) {
        ReportData data = buildReportData(reportType, range, startDate, endDate);
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Report");
            Row titleRow = sheet.createRow(0);
            titleRow.createCell(0).setCellValue(data.title + " (" + data.period + ")");

            Row headerRow = sheet.createRow(2);
            for (int i = 0; i < data.headers.size(); i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(data.headers.get(i));
            }

            int rowIdx = 3;
            for (List<String> rowData : data.rows) {
                Row row = sheet.createRow(rowIdx++);
                for (int i = 0; i < rowData.size(); i++) {
                    row.createCell(i).setCellValue(rowData.get(i) != null ? rowData.get(i) : "");
                }
            }
            for (int i = 0; i < data.headers.size(); i++) {
                sheet.autoSizeColumn(i);
            }
            workbook.write(out);
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate Excel report", ex);
        }
    }

    private ReportData buildReportData(String reportType, String range, LocalDate customStart, LocalDate customEnd) {
        String effectiveRange = switch (reportType.toUpperCase()) {
            case "DAILY_SALES" -> "TODAY";
            case "WEEKLY_SALES" -> "LAST_7_DAYS";
            case "MONTHLY_SALES" -> "THIS_MONTH";
            default -> range != null ? range : "LAST_30_DAYS";
        };
        AnalyticsDtos.FullAnalyticsResponse analytics = analyticsService.getAnalytics(effectiveRange, customStart, customEnd);
        LocalDate s = LocalDate.parse(analytics.startDate());
        LocalDate e = LocalDate.parse(analytics.endDate());
        Instant startInstant = s.atStartOfDay(IST).toInstant();
        Instant endInstant = e.plusDays(1).atStartOfDay(IST).toInstant().minusMillis(1);
        String period = s + " to " + e;

        return switch (reportType.toUpperCase()) {
            case "ORDERS" -> {
                List<Order> orders = orderRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(startInstant, endInstant);
                List<List<String>> rows = orders.stream().map(o -> List.of(
                        o.getOrderNumber(),
                        "Table #" + o.getTable().getTableNumber(),
                        o.getSource().name(),
                        o.getStatus().name(),
                        String.valueOf(o.getItems().size()),
                        o.getSubtotalAmount().toPlainString(),
                        DTF.format(o.getCreatedAt())
                )).toList();
                yield new ReportData("Order Report", period,
                        List.of("Order No", "Table", "Source", "Status", "Items", "Subtotal", "Created At"), rows);
            }
            case "FOOD_ITEMS" -> {
                // Use full item list via orders
                List<Order> orders = orderRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(startInstant, endInstant);
                var map = new java.util.LinkedHashMap<String, long[]>();
                var amtMap = new java.util.LinkedHashMap<String, java.math.BigDecimal>();
                orders.stream().filter(o -> o.getStatus() != com.hotelmaitri.restaurant.domain.enums.OrderStatus.CANCELLED)
                        .flatMap(o -> o.getItems().stream())
                        .forEach(oi -> {
                            map.computeIfAbsent(oi.getItemNameSnapshot(), k -> new long[1])[0] += oi.getQuantity();
                            amtMap.merge(oi.getItemNameSnapshot(), oi.getLineTotal(), java.math.BigDecimal::add);
                        });
                List<List<String>> rows = map.entrySet().stream()
                        .map(en -> List.of(en.getKey(), String.valueOf(en.getValue()[0]), amtMap.get(en.getKey()).toPlainString()))
                        .toList();
                yield new ReportData("Food Item Sales Report", period,
                        List.of("Menu Item", "Quantity Sold", "Gross Sales"), rows);
            }
            case "PAYMENTS" -> {
                List<Payment> payments = paymentRepository.findByPaidAtBetweenOrderByPaidAtDesc(startInstant, endInstant);
                List<List<String>> rows = payments.stream().map(p -> List.of(
                        p.getBill().getBillNumber(),
                        p.getPaymentMethod().name(),
                        p.getAmount().toPlainString(),
                        p.getGatewayStatus().name(),
                        p.getReferenceNumber() != null ? p.getReferenceNumber() : "-",
                        p.getRecordedByUser().getUsername(),
                        DTF.format(p.getPaidAt())
                )).toList();
                yield new ReportData("Payment Report", period,
                        List.of("Bill No", "Method", "Amount", "Verification", "Reference", "Staff", "Paid At"), rows);
            }
            case "GST" -> {
                List<Bill> bills = billRepository.findByGeneratedAtBetweenOrderByGeneratedAtDesc(startInstant, endInstant);
                List<List<String>> rows = bills.stream().map(b -> List.of(
                        b.getBillNumber(),
                        "Table #" + b.getTable().getTableNumber(),
                        b.getSubtotal().toPlainString(),
                        b.getDiscountAmount().toPlainString(),
                        b.getGstPercentage().toPlainString() + "%",
                        b.getGstAmount().toPlainString(),
                        b.getGrandTotal().toPlainString(),
                        DTF.format(b.getGeneratedAt())
                )).toList();
                yield new ReportData("GST Collection Report", period,
                        List.of("Bill No", "Table", "Subtotal", "Discount", "GST %", "GST Amount", "Grand Total", "Date"), rows);
            }
            case "TABLES" -> {
                List<List<String>> rows = analytics.tableAnalytics().stream().map(t -> List.of(
                        "Table #" + t.tableNumber(),
                        t.displayName(),
                        String.valueOf(t.sessionCount()),
                        String.valueOf(t.avgOccupancyMinutes()) + " min",
                        t.revenue().toPlainString()
                )).toList();
                yield new ReportData("Table-Wise Report", period,
                        List.of("Table", "Name", "Sessions", "Avg Occupancy", "Total Revenue"), rows);
            }
            default -> {
                List<List<String>> rows = new ArrayList<>();
                for (AnalyticsDtos.TimeSeriesPoint pt : analytics.revenueTrend()) {
                    rows.add(List.of(pt.label(), String.valueOf(pt.orders()), pt.revenue().toPlainString()));
                }
                yield new ReportData("Sales Report (" + reportType + ")", period,
                        List.of("Date", "Orders", "Revenue"), rows);
            }
        };
    }

    private record ReportData(String title, String period, List<String> headers, List<List<String>> rows) {}
}
