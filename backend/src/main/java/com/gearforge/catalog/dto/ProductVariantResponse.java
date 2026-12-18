package com.gearforge.catalog.dto;

import com.gearforge.catalog.ProductVariant;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

public record ProductVariantResponse(
        UUID id,
        String sku,
        String variantName,
        Map<String, Object> attributes,
        BigDecimal price,
        BigDecimal compareAtPrice,
        int stockQuantity,
        String imageUrl,
        boolean active
) implements Serializable {

    public static ProductVariantResponse from(ProductVariant variant) {
        return new ProductVariantResponse(
                variant.getId(),
                variant.getSku(),
                variant.getVariantName(),
                variant.getAttributes() != null ? new LinkedHashMap<>(variant.getAttributes()) : Map.of(),
                variant.getPrice(),
                variant.getCompareAtPrice(),
                variant.getStockQuantity(),
                variant.getImageUrl(),
                variant.isActive()
        );
    }
}
