package com.gearforge.catalog.dto;

import com.gearforge.catalog.ProductImage;

import java.io.Serializable;

public record ProductImageResponse(
        Long id,
        String imageUrl,
        String altText,
        int displayOrder
) implements Serializable {

    public static ProductImageResponse from(ProductImage image) {
        return new ProductImageResponse(
                image.getId(),
                image.getImageUrl(),
                image.getAltText(),
                image.getDisplayOrder()
        );
    }
}
