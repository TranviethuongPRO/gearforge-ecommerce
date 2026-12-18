package com.gearforge.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdminCategoryRequest(
        @NotBlank(message = "Tên danh mục không được để trống")
        @Size(max = 120, message = "Tên danh mục tối đa 120 ký tự")
        String name,

        @NotBlank(message = "Slug danh mục không được để trống")
        @Size(max = 140, message = "Slug danh mục tối đa 140 ký tự")
        String slug,

        String description,

        @Size(max = 500, message = "URL ảnh tối đa 500 ký tự")
        String imageUrl,

        Long parentId,

        Integer displayOrder
) {
}
