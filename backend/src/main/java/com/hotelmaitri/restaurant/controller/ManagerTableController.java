package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.domain.entity.RestaurantTable;
import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.service.QrCodeService;
import com.hotelmaitri.restaurant.service.TableSessionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/manager/tables")
@PreAuthorize("hasRole('MANAGER')")
public class ManagerTableController {

    private final TableSessionService tableSessionService;
    private final QrCodeService qrCodeService;

    public ManagerTableController(TableSessionService tableSessionService, QrCodeService qrCodeService) {
        this.tableSessionService = tableSessionService;
        this.qrCodeService = qrCodeService;
    }

    @GetMapping
    public List<RestaurantDtos.TableResponse> listAll() {
        return tableSessionService.getAllTables(true);
    }

    @PostMapping
    public RestaurantDtos.TableResponse create(
            @Valid @RequestBody RestaurantDtos.TableCreateRequest req, Authentication auth) {
        return tableSessionService.createTable(req, auth.getName());
    }

    @PutMapping("/{id}")
    public RestaurantDtos.TableResponse update(
            @PathVariable Long id,
            @Valid @RequestBody RestaurantDtos.TableUpdateRequest req,
            Authentication auth) {
        return tableSessionService.updateTable(id, req, auth.getName());
    }

    @PostMapping("/{id}/regenerate-qr")
    public RestaurantDtos.TableResponse regenerateQr(@PathVariable Long id, Authentication auth) {
        return tableSessionService.regenerateQrToken(id, auth.getName());
    }

    @GetMapping("/{id}/qr")
    public ResponseEntity<byte[]> downloadQr(@PathVariable Long id) {
        RestaurantTable table = tableSessionService.getTableById(id);
        byte[] png = qrCodeService.generateQrPng(table.getQrToken(), 420);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"table-" + table.getTableNumber() + "-qr.png\"")
                .contentType(MediaType.IMAGE_PNG)
                .body(png);
    }
}
