package com.hotelmaitri.restaurant.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static class WindowCounter {
        volatile long windowStartMs;
        final AtomicInteger count = new AtomicInteger(0);

        WindowCounter(long windowStartMs) {
            this.windowStartMs = windowStartMs;
        }
    }

    private final Map<String, WindowCounter> buckets = new ConcurrentHashMap<>();
    private static final long WINDOW_MS = 60_000L;
    private static final int AUTH_LIMIT_PER_MIN = 40;
    private static final int PUBLIC_LIMIT_PER_MIN = 240;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        int limit = -1;
        String bucketPrefix = null;

        if (path.startsWith("/api/auth/")) {
            limit = AUTH_LIMIT_PER_MIN;
            bucketPrefix = "AUTH:";
        } else if (path.startsWith("/api/public/")) {
            limit = PUBLIC_LIMIT_PER_MIN;
            bucketPrefix = "PUB:";
        }

        if (limit > 0) {
            String clientIp = extractClientIp(request);
            String key = bucketPrefix + clientIp;
            long now = System.currentTimeMillis();
            WindowCounter counter = buckets.computeIfAbsent(key, k -> new WindowCounter(now));
            synchronized (counter) {
                if (now - counter.windowStartMs >= WINDOW_MS) {
                    counter.windowStartMs = now;
                    counter.count.set(0);
                }
                if (counter.count.incrementAndGet() > limit) {
                    response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                    response.setContentType("application/json");
                    response.getWriter().write("{\"status\":429,\"error\":\"Too Many Requests\",\"message\":\"Rate limit exceeded. Please retry shortly.\"}");
                    return;
                }
            }
        }
        filterChain.doFilter(request, response);
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
