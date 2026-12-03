package com.hotelmaitri.restaurant.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.util.Map;

@Service
public class QrCodeService {

    private static final Logger log = LoggerFactory.getLogger(QrCodeService.class);

    private final String frontendBaseUrl;

    public QrCodeService(@Value("${app.frontend.base-url:}") String frontendBaseUrl) {
        String normalized = frontendBaseUrl != null ? frontendBaseUrl.trim() : "";
        while (normalized.endsWith("/")) {
            normalized = normalized.substring(0, normalized.length() - 1);
        }
        if (normalized.isEmpty()) {
            log.warn("app.frontend.base-url (FRONTEND_BASE_URL) is not set; QR links will use relative /menu?t= paths until configured.");
        }
        this.frontendBaseUrl = normalized;
    }

    public String buildTableMenuUrl(String qrToken) {
        if (frontendBaseUrl.isEmpty()) {
            return "/menu?t=" + qrToken;
        }
        return frontendBaseUrl + "/menu?t=" + qrToken;
    }

    public byte[] generateQrPng(String qrToken, int size) {
        try {
            String url = buildTableMenuUrl(qrToken);
            QRCodeWriter writer = new QRCodeWriter();
            Map<EncodeHintType, Object> hints = Map.of(
                    EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.H,
                    EncodeHintType.MARGIN, 2
            );
            BitMatrix matrix = writer.encode(url, BarcodeFormat.QR_CODE, size, size, hints);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", out);
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate QR code image", ex);
        }
    }
}
