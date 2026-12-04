package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.dto.BillingDtos;
import com.hotelmaitri.restaurant.service.BillingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/manager/bills")
@PreAuthorize("hasRole('MANAGER')")
public class ManagerBillingController {

    private final BillingService billingService;

    public ManagerBillingController(BillingService billingService) {
        this.billingService = billingService;
    }

    @GetMapping
    public List<BillingDtos.BillResponse> getAllBills() {
        return billingService.getAllBills();
    }

    @GetMapping("/{billId}")
    public BillingDtos.BillResponse getBill(@PathVariable Long billId) {
        return billingService.getBillById(billId);
    }

    @GetMapping("/session/{sessionId}")
    public BillingDtos.BillResponse getBillBySession(@PathVariable Long sessionId) {
        return billingService.getBillBySession(sessionId);
    }

    @PostMapping("/generate")
    public BillingDtos.BillResponse generateBill(
            @Valid @RequestBody BillingDtos.GenerateBillRequest req, Authentication auth) {
        return billingService.generateOrRefreshBill(req, auth.getName());
    }

    @PostMapping("/{billId}/payments")
    public BillingDtos.BillResponse recordPayment(
            @PathVariable Long billId,
            @Valid @RequestBody BillingDtos.RecordPaymentRequest req,
            Authentication auth) {
        return billingService.recordPayment(billId, req, auth.getName());
    }

    @PostMapping("/{billId}/payments/{paymentId}/confirm")
    public BillingDtos.BillResponse confirmCustomerPayment(
            @PathVariable Long billId,
            @PathVariable Long paymentId,
            Authentication auth) {
        return billingService.confirmCustomerPayment(billId, paymentId, auth.getName());
    }

    @DeleteMapping("/{billId}/payments/{paymentId}")
    public BillingDtos.BillResponse rejectCustomerPayment(
            @PathVariable Long billId,
            @PathVariable Long paymentId,
            Authentication auth) {
        return billingService.rejectCustomerPayment(billId, paymentId, auth.getName());
    }

    @PostMapping("/{billId}/close")
    public BillingDtos.BillResponse closeBill(@PathVariable Long billId, Authentication auth) {
        return billingService.closeBill(billId, auth.getName());
    }

    @GetMapping("/{billId}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long billId) {
        BillingDtos.BillResponse bill = billingService.getBillById(billId);
        byte[] pdf = billingService.generateBillPdf(billId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + bill.billNumber() + ".pdf\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
