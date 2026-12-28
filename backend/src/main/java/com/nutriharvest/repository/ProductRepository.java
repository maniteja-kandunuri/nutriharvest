package com.nutriharvest.repository;

import com.nutriharvest.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {
    Optional<Product> findBySlug(String slug);
    Optional<Product> findBySlugAndStatus(String slug, Product.Status status);
    boolean existsBySlug(String slug);
    long countByStatus(Product.Status status);
    long countByCategoryId(UUID categoryId);
    List<Product> findByStatusAndFeaturedTrueOrderByPopularityScoreDescCreatedAtDesc(Product.Status status, Pageable pageable);
    List<Product> findByStatusAndBestsellerTrueOrderByPopularityScoreDescCreatedAtDesc(Product.Status status, Pageable pageable);
    List<Product> findByStatusAndCategoryIdAndIdNotOrderByPopularityScoreDesc(Product.Status status, UUID categoryId, UUID excludeId, Pageable pageable);
    Page<Product> findByStatusOrderByCreatedAtDesc(Product.Status status, Pageable pageable);
}
