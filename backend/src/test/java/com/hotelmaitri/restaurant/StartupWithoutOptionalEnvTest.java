package com.hotelmaitri.restaurant;

import com.hotelmaitri.restaurant.service.QrCodeService;
import com.hotelmaitri.restaurant.service.TableSessionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.frontend.base-url=",
        "app.cors.allowed-origins="
})
class StartupWithoutOptionalEnvTest {

    @Autowired
    private QrCodeService qrCodeService;

    @Autowired
    private TableSessionService tableSessionService;

    @Test
    void contextLoadsWhenFrontendAndCorsEnvAreEmpty() {
        assertThat(qrCodeService).isNotNull();
        assertThat(tableSessionService).isNotNull();
        assertThat(qrCodeService.buildTableMenuUrl("test-tok")).isEqualTo("/menu?t=test-tok");
    }
}
