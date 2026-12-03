package com.hotelmaitri.restaurant;

import com.hotelmaitri.restaurant.service.QrCodeService;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class QrCodeServiceTest {

    @Test
    void handlesMissingOrBlankFrontendBaseUrlSafely() {
        QrCodeService emptyService = new QrCodeService("");
        assertThat(emptyService.buildTableMenuUrl("tok-123")).isEqualTo("/menu?t=tok-123");
        byte[] pngFromEmpty = emptyService.generateQrPng("tok-123", 200);
        assertThat(pngFromEmpty).hasSizeGreaterThan(100);
        // PNG magic bytes: 89 50 4E 47
        assertThat(pngFromEmpty[0]).isEqualTo((byte) 0x89);
        assertThat(pngFromEmpty[1]).isEqualTo((byte) 0x50);

        QrCodeService nullService = new QrCodeService(null);
        assertThat(nullService.buildTableMenuUrl("tok-123")).isEqualTo("/menu?t=tok-123");
    }

    @Test
    void trimsWhitespaceAndTrailingSlashesFromFrontendBaseUrl() {
        QrCodeService service = new QrCodeService("  https://hotel-maitri.vercel.app///  ");
        assertThat(service.buildTableMenuUrl("tok-abc"))
                .isEqualTo("https://hotel-maitri.vercel.app/menu?t=tok-abc");
        byte[] png = service.generateQrPng("tok-abc", 300);
        assertThat(png).hasSizeGreaterThan(100);
    }
}
