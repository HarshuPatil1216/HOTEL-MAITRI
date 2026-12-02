package com.hotelmaitri.restaurant.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Normalizes cloud provider DATABASE_URL (postgres:// or postgresql://) into Spring Boot JDBC properties
 * when SPRING_DATASOURCE_URL is omitted or uses non-JDBC scheme.
 */
public class DatabaseUrlEnvironmentPostProcessor implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String springUrl = environment.getProperty("SPRING_DATASOURCE_URL");
        String databaseUrl = environment.getProperty("DATABASE_URL");
        String candidate = (springUrl != null && !springUrl.isBlank()) ? springUrl.trim() : (databaseUrl != null ? databaseUrl.trim() : null);

        if (candidate == null || candidate.startsWith("jdbc:")) {
            return;
        }
        if (!candidate.startsWith("postgres://") && !candidate.startsWith("postgresql://")) {
            return;
        }

        try {
            String normalizedScheme = candidate.replaceFirst("^postgres://", "postgresql://");
            URI uri = URI.create(normalizedScheme);
            String host = uri.getHost();
            int port = uri.getPort() > 0 ? uri.getPort() : 5432;
            String path = uri.getPath();
            String query = uri.getRawQuery();
            String jdbcUrl = "jdbc:postgresql://" + host + ":" + port + path + (query != null && !query.isBlank() ? "?" + query : "");

            Map<String, Object> props = new HashMap<>();
            props.put("spring.datasource.url", jdbcUrl);

            String userInfo = uri.getRawUserInfo();
            if (userInfo != null && !userInfo.isBlank()) {
                String[] parts = userInfo.split(":", 2);
                String existingUser = environment.getProperty("SPRING_DATASOURCE_USERNAME");
                if (existingUser == null || existingUser.isBlank()) {
                    props.put("spring.datasource.username", URLDecoder.decode(parts[0], StandardCharsets.UTF_8));
                }
                if (parts.length > 1) {
                    String existingPass = environment.getProperty("SPRING_DATASOURCE_PASSWORD");
                    if (existingPass == null || existingPass.isBlank()) {
                        props.put("spring.datasource.password", URLDecoder.decode(parts[1], StandardCharsets.UTF_8));
                    }
                }
            }
            environment.getPropertySources().addFirst(new MapPropertySource("cloudDatabaseUrlOverride", props));
        } catch (Exception ignored) {
            // Fall through to standard Spring Boot datasource configuration
        }
    }
}
