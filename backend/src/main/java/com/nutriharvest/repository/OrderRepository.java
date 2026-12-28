package com.nutriharvest.repository;

import com.nutriharvest.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, UUID>, JpaSpecificationExecutor<Order> {
    Optional<Order> findByOrderNumber(String orderNumber);
    Optional<Order> findByIdAndUserId(UUID id, UUID userId);
    Page<Order> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);
    List<Order> findTop10ByOrderByCreatedAtDesc();

    long countByOrderStatus(Order.OrderStatus status);
    long countByOrderStatusIn(List<Order.OrderStatus> statuses);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.paymentStatus = 'PAID' AND o.orderStatus <> 'CANCELLED' AND o.orderStatus <> 'REFUNDED'")
    BigDecimal sumTotalRevenue();

    @Query("SELECT o FROM Order o WHERE o.createdAt >= :since AND o.orderStatus <> 'CANCELLED' ORDER BY o.createdAt ASC")
    List<Order> findRecentValidOrders(@Param("since") Instant since);

    @Query("SELECT CASE WHEN COUNT(o) > 0 THEN TRUE ELSE FALSE END FROM Order o JOIN o.items oi " +
           "WHERE o.user.id = :userId AND oi.productId = :productId AND o.orderStatus = 'DELIVERED'")
    boolean hasDeliveredPurchase(@Param("userId") UUID userId, @Param("productId") UUID productId);
}
