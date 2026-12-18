package com.gearforge.catalog.dto;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record ProductDetailResponse(
        UUID id,
        String name,
        String slug,
        String shortDescription,
        String description,
        String thumbnailUrl,
        String brandName,
        String brandSlug,
        String categoryName,
        String categorySlug,
        boolean featured,
        Map<String, Object> specs,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        int totalStock,
        List<ProductVariantResponse> variants,
        List<ProductImageResponse> images
) implements Serializable {
}
