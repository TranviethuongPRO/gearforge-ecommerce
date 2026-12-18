package com.gearforge.admin.dto;

import com.gearforge.catalog.ProductStatus;
import com.gearforge.catalog.dto.ProductVariantResponse;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record AdminProductResponse(
        UUID id,
        String name,
        String slug,
        String shortDescription,
        String description,
        String thumbnailUrl,
        ProductStatus status,
        boolean featured,
        Long categoryId,
        String categoryName,
        Long brandId,
        String brandName,
        Map<String, Object> specs,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        int totalStock,
        List<ProductVariantResponse> variants,
        Instant createdAt,
        Instant updatedAt
) {
}
