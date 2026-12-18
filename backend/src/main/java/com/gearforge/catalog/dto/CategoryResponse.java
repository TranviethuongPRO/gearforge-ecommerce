package com.gearforge.catalog.dto;

import com.gearforge.catalog.Category;

import java.io.Serializable;

public record CategoryResponse(
        Long id,
        String name,
        String slug,
        String description,
        String imageUrl,
        Long parentId,
        int displayOrder
) implements Serializable {

    public static CategoryResponse from(Category category) {
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.getImageUrl(),
                category.getParent() != null ? category.getParent().getId() : null,
                category.getDisplayOrder()
        );
    }
}
