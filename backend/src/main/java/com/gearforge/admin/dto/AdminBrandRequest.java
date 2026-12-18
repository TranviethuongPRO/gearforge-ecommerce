package com.gearforge.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdminBrandRequest(
        @NotBlank(message = "Tên thương hiệu không được để trống")
        @Size(max = 120, message = "Tên thương hiệu tối đa 120 ký tự")
        String name,

        @NotBlank(message = "Slug thương hiệu không được để trống")
        @Size(max = 140, message = "Slug thương hiệu tối đa 140 ký tự")
        String slug,

        @Size(max = 500, message = "URL logo tối đa 500 ký tự")
        String logoUrl,

        String description
) {
}
