package com.nutriharvest.repository;

import com.nutriharvest.entity.Inventory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InventoryRepository extends JpaRepository<Inventory, UUID> {
    Optional<Inventory> findByVariantId(UUID variantId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Inventory i SET i.quantityAvailable = i.quantityAvailable - :qty, i.version = i.version + 1, i.updatedAt = CURRENT_TIMESTAMP " +
           "WHERE i.variant.id = :variantId AND i.quantityAvailable >= :qty")
    int decrementStockIfAvailable(@Param("variantId") UUID variantId, @Param("qty") int qty);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Inventory i SET i.quantityAvailable = i.quantityAvailable + :qty, i.version = i.version + 1, i.updatedAt = CURRENT_TIMESTAMP " +
           "WHERE i.variant.id = :variantId")
    int incrementStock(@Param("variantId") UUID variantId, @Param("qty") int qty);

    @Query("SELECT COUNT(i) FROM Inventory i WHERE i.quantityAvailable <= i.lowStockThreshold")
    long countLowStock();

    @Query("SELECT i FROM Inventory i JOIN FETCH i.variant v JOIN FETCH v.product p ORDER BY i.quantityAvailable ASC")
    List<Inventory> findAllWithVariantAndProduct();
}
