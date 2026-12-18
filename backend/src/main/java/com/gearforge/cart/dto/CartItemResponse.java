package com.gearforge.cart.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record CartItemResponse(
        UUID id,
        UUID variantId,
        UUID productId,
        String productName,
        String productSlug,
        String variantName,
        String sku,
        String imageUrl,
        BigDecimal unitPrice,
        int quantity,
        int stockQuantity,
        BigDecimal lineTotal
) {
}
