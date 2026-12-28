package com.nutriharvest.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutriharvest.entity.AdminActivityLog;
import com.nutriharvest.repository.AdminActivityLogRepository;
import com.nutriharvest.security.SecurityUtils;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class AuditLogService {
    private final AdminActivityLogRepository repository;
    private final ObjectMapper objectMapper;

    public AuditLogService(AdminActivityLogRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    public void log(String action, String entityType, String entityId, Map<String, Object> details) {
        AdminActivityLog entry = new AdminActivityLog();
        SecurityUtils.currentPrincipal().ifPresent(p -> {
            entry.setAdminUserId(p.getId());
            entry.setAdminEmail(p.getEmail());
        });
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        if (details != null && !details.isEmpty()) {
            try {
                entry.setDetails(objectMapper.writeValueAsString(details));
            } catch (Exception ignored) {
                entry.setDetails("{\"note\":\"serialization_failed\"}");
            }
        }
        repository.save(entry);
    }
}
