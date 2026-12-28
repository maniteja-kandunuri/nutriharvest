package com.nutriharvest.service;

import com.nutriharvest.entity.BusinessSetting;
import com.nutriharvest.repository.BusinessSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class SettingsService {
    private final BusinessSettingRepository repository;

    public SettingsService(BusinessSettingRepository repository) {
        this.repository = repository;
    }

    public Map<String, String> getAllAsMap() {
        Map<String, String> map = new LinkedHashMap<>();
        repository.findAll().forEach(s -> map.put(s.getSettingKey(), s.getSettingValue() != null ? s.getSettingValue() : ""));
        return map;
    }

    public List<BusinessSetting> getAll() {
        return repository.findAll().stream()
                .sorted(Comparator.comparing(BusinessSetting::getSettingGroup).thenComparing(BusinessSetting::getSettingKey))
                .toList();
    }

    public Map<String, String> getPublicSettings() {
        Set<String> allowed = Set.of(
                "business_name", "business_tagline", "business_email", "business_phone",
                "whatsapp_number", "business_address", "instagram_url", "facebook_url",
                "linkedin_url", "youtube_url", "flat_shipping_fee", "free_shipping_threshold",
                "express_shipping_fee", "default_tax_rate", "cod_enabled", "brand_story_note"
        );
        Map<String, String> all = getAllAsMap();
        Map<String, String> result = new LinkedHashMap<>();
        for (String key : allowed) {
            result.put(key, all.getOrDefault(key, ""));
        }
        return result;
    }

    public String getString(String key, String fallback) {
        return repository.findById(key)
                .map(BusinessSetting::getSettingValue)
                .filter(v -> v != null && !v.isBlank())
                .orElse(fallback);
    }

    public BigDecimal getDecimal(String key, BigDecimal fallback) {
        try {
            return new BigDecimal(getString(key, fallback.toPlainString()).trim());
        } catch (Exception e) {
            return fallback;
        }
    }

    public boolean getBoolean(String key, boolean fallback) {
        String val = getString(key, String.valueOf(fallback));
        return Boolean.parseBoolean(val.trim());
    }

    public Set<String> getCancellableStatuses() {
        String raw = getString("cancellable_statuses", "ORDER_PLACED,PAYMENT_CONFIRMED,PROCESSING");
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .collect(Collectors.toSet());
    }

    @Transactional
    public void updateSettings(Map<String, String> updates) {
        for (var entry : updates.entrySet()) {
            BusinessSetting setting = repository.findById(entry.getKey()).orElseGet(() -> {
                BusinessSetting created = new BusinessSetting();
                created.setSettingKey(entry.getKey());
                created.setSettingGroup("GENERAL");
                return created;
            });
            setting.setSettingValue(entry.getValue() != null ? entry.getValue().trim() : "");
            repository.save(setting);
        }
    }
}
