package com.gearforge.catalog.dto;

import com.gearforge.catalog.Brand;

import java.io.Serializable;

public record BrandResponse(
        Long id,
        String name,
        String slug,
        String logoUrl,
        String description
) implements Serializable {

    public static BrandResponse from(Brand brand) {
        return new BrandResponse(
                brand.getId(),
                brand.getName(),
                brand.getSlug(),
                brand.getLogoUrl(),
                brand.getDescription()
        );
    }
}
