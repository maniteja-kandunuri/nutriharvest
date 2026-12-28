package com.nutriharvest.repository;

import com.nutriharvest.entity.AdminActivityLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface AdminActivityLogRepository extends JpaRepository<AdminActivityLog, UUID> {
    Page<AdminActivityLog> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
