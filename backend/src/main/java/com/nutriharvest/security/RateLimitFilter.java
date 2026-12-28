package com.nutriharvest.security;

import com.nutriharvest.config.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RateLimitFilter extends OncePerRequestFilter {
    private static final long WINDOW_MS = 60_000L;
    private final AppProperties properties;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    private static class WindowCounter {
        volatile long windowStart;
        final AtomicInteger count = new AtomicInteger(0);
        WindowCounter(long start) { this.windowStart = start; }
    }

    public RateLimitFilter(AppProperties properties) {
        this.properties = properties;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        int limit = -1;
        String bucket = null;
        if (path.startsWith("/api/v1/auth/") && "POST".equalsIgnoreCase(request.getMethod())) {
            limit = properties.getRateLimit().getAuthRequestsPerMinute();
            bucket = "auth";
        } else if ((path.equals("/api/v1/wholesale/enquiries") || path.equals("/api/v1/contact") || path.equals("/api/v1/newsletter/subscribe"))
                && "POST".equalsIgnoreCase(request.getMethod())) {
            limit = properties.getRateLimit().getEnquiryRequestsPerMinute();
            bucket = "enquiry";
        }

        if (limit > 0) {
            String ip = request.getHeader("X-Forwarded-For");
            if (ip == null || ip.isBlank()) ip = request.getRemoteAddr();
            else ip = ip.split(",")[0].trim();

            String key = bucket + ":" + ip;
            long now = System.currentTimeMillis();
            WindowCounter counter = counters.compute(key, (k, existing) -> {
                if (existing == null || now - existing.windowStart > WINDOW_MS) {
                    return new WindowCounter(now);
                }
                return existing;
            });

            if (counter.count.incrementAndGet() > limit) {
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write("{\"timestamp\":\"" + Instant.now() + "\",\"status\":429,\"code\":\"RATE_LIMITED\",\"message\":\"Too many requests. Please wait a minute and try again.\"}");
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
