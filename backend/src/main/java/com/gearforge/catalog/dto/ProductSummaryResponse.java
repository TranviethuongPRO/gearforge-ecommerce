package com.gearforge.catalog.dto;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.UUID;

public record ProductSummaryResponse(
        UUID id,
        String name,
        String slug,
        String shortDescription,
        String thumbnailUrl,
        String brandName,
        String brandSlug,
        String categoryName,
        String categorySlug,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        BigDecimal compareAtPrice,
        int totalStock,
        boolean featured
) implements Serializable {
}
