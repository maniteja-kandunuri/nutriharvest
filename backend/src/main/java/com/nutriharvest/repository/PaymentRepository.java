package com.nutriharvest.repository;

import com.nutriharvest.entity.Payment;
import com.nutriharvest.entity.PaymentWebhookEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    Optional<Payment> findByProviderOrderId(String providerOrderId);
    Optional<Payment> findByProviderPaymentId(String providerPaymentId);
    Optional<Payment> findTopByOrderIdOrderByCreatedAtDesc(UUID orderId);
}
