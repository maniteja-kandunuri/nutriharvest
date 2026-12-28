package com.nutriharvest.repository;

import com.nutriharvest.entity.WholesaleEnquiry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface WholesaleEnquiryRepository extends JpaRepository<WholesaleEnquiry, UUID> {
    Page<WholesaleEnquiry> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<WholesaleEnquiry> findByStatusOrderByCreatedAtDesc(WholesaleEnquiry.Status status, Pageable pageable);
    Optional<WholesaleEnquiry> findByReferenceNumber(String referenceNumber);
    long countByStatus(WholesaleEnquiry.Status status);
}
