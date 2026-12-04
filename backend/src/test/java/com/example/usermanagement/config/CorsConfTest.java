package com.example.usermanagement.config;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;

class CorsConfTest {

    @Test
    void allowsBothLocalFrontendOriginsAndRejectsOtherOrigins() {
        CorsConf corsConf = new CorsConf();
        HttpServletRequest request = new MockHttpServletRequest("GET", "/api/auth/csrf");
        CorsConfiguration configuration = corsConf.corsConfigurationSource()
                .getCorsConfiguration(request);

        assertThat(configuration).isNotNull();
        assertThat(configuration.checkOrigin("https://localhost:5500"))
                .isEqualTo("https://localhost:5500");
        assertThat(configuration.checkOrigin("https://127.0.0.1:5500"))
                .isEqualTo("https://127.0.0.1:5500");
        assertThat(configuration.checkOrigin("https://example.com")).isNull();
    }
}
