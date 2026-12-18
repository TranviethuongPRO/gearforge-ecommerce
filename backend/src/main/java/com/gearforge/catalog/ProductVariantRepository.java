package com.gearforge.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, UUID> {

    List<ProductVariant> findByProductIdAndActiveTrueOrderByPriceAsc(UUID productId);

    List<ProductVariant> findByProductIdInAndActiveTrue(Collection<UUID> productIds);

    List<ProductVariant> findByProductIdOrderByPriceAsc(UUID productId);

    List<ProductVariant> findByProductIdInOrderByPriceAsc(Collection<UUID> productIds);

    boolean existsBySku(String sku);

    boolean existsBySkuAndIdNot(String sku, UUID id);

    long countByStockQuantityLessThanEqual(int threshold);
}
