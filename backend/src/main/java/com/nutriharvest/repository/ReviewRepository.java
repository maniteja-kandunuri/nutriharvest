package com.nutriharvest.repository;

import com.nutriharvest.entity.Review;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {
    List<Review> findByProductIdAndApprovedTrueOrderByCreatedAtDesc(UUID productId);
    List<Review> findByApprovedTrueOrderByCreatedAtDesc(Pageable pageable);
    List<Review> findAllByOrderByCreatedAtDesc();

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.product.id = :productId AND r.approved = TRUE")
    Double findAverageRating(@Param("productId") UUID productId);

    long countByProductIdAndApprovedTrue(UUID productId);
}
