package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.dto.AnalyticsDtos;
import com.hotelmaitri.restaurant.service.AnalyticsService;
import com.hotelmaitri.restaurant.service.ReportExportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/manager")
@PreAuthorize("hasRole('MANAGER')")
public class ManagerAnalyticsController {

    private final AnalyticsService analyticsService;
    private final ReportExportService reportExportService;

    public ManagerAnalyticsController(AnalyticsService analyticsService, ReportExportService reportExportService) {
        this.analyticsService = analyticsService;
        this.reportExportService = reportExportService;
    }

    @GetMapping("/analytics/summary")
    public AnalyticsDtos.DashboardSummary getSummary() {
        return analyticsService.getDashboardSummary();
    }

    @GetMapping("/analytics/full")
    public AnalyticsDtos.FullAnalyticsResponse getFullAnalytics(
            @RequestParam(defaultValue = "LAST_7_DAYS") String range,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return analyticsService.getAnalytics(range, startDate, endDate);
    }

    @GetMapping("/reports/export")
    public ResponseEntity<byte[]> exportReport(
            @RequestParam String reportType,
            @RequestParam(defaultValue = "PDF") String format,
            @RequestParam(defaultValue = "LAST_30_DAYS") String range,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        boolean isExcel = "EXCEL".equalsIgnoreCase(format) || "XLSX".equalsIgnoreCase(format);
        byte[] bytes = isExcel
                ? reportExportService.exportReportExcel(reportType, range, startDate, endDate)
                : reportExportService.exportReportPdf(reportType, range, startDate, endDate);
        String ext = isExcel ? "xlsx" : "pdf";
        MediaType mediaType = isExcel
                ? MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
                : MediaType.APPLICATION_PDF;
        String filename = "hotel-maitri-" + reportType.toLowerCase() + "-report." + ext;

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(mediaType)
                .body(bytes);
    }
}
