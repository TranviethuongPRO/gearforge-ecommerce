package com.gearforge.admin.dto;

import com.gearforge.catalog.ProductStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

public record AdminProductRequest(
        @NotNull(message = "Danh mục không được để trống")
        Long categoryId,

        @NotNull(message = "Thương hiệu không được để trống")
        Long brandId,

        @NotBlank(message = "Tên sản phẩm không được để trống")
        @Size(max = 255, message = "Tên sản phẩm tối đa 255 ký tự")
        String name,

        @NotBlank(message = "Slug không được để trống")
        @Size(max = 280, message = "Slug tối đa 280 ký tự")
        String slug,

        @Size(max = 500, message = "Mô tả ngắn tối đa 500 ký tự")
        String shortDescription,

        String description,

        Map<String, Object> specs,

        @Size(max = 500, message = "URL ảnh đại diện tối đa 500 ký tự")
        String thumbnailUrl,

        ProductStatus status,

        Boolean featured,

        @Valid
        List<AdminVariantRequest> variants
) {
}
