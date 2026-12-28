package com.nutriharvest.service;

import com.nutriharvest.config.AppProperties;
import com.nutriharvest.entity.Order;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Extensible shipping provider interface. Uses MANUAL tracking updates by default
 * and is structured for future Shiprocket or courier API integration.
 */
@Service
public class ShippingProviderService {
    private static final Logger log = LoggerFactory.getLogger(ShippingProviderService.class);

    public record ExternalShipmentResult(boolean integrated, String providerName, String externalShipmentId, String message) {}

    private final AppProperties properties;

    public ShippingProviderService(AppProperties properties) {
        this.properties = properties;
    }

    public String activeProvider() {
        return properties.getShipping().getProvider().toUpperCase();
    }

    public ExternalShipmentResult registerShipmentIfIntegrated(Order order) {
        if ("SHIPROCKET".equalsIgnoreCase(activeProvider())) {
            if (properties.getShipping().getShiprocketEmail().isBlank() ||
                properties.getShipping().getShiprocketPassword().isBlank()) {
                log.warn("Shiprocket selected but SHIPROCKET_EMAIL/PASSWORD not configured.");
                return new ExternalShipmentResult(false, "SHIPROCKET", null,
                        "Shiprocket credentials not configured; use manual tracking updates.");
            }
            // Hook point for live Shiprocket order creation API call once credentials are supplied.
            return new ExternalShipmentResult(false, "SHIPROCKET", null,
                    "Ready for Shiprocket API integration; manual tracking update applied.");
        }
        return new ExternalShipmentResult(false, "MANUAL", null, "Manual shipment tracking active.");
    }
}
