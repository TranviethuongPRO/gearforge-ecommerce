package com.gearforge.admin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.Map;

public record AdminVariantRequest(
        @NotBlank(message = "SKU không được để trống")
        @Size(max = 80, message = "SKU tối đa 80 ký tự")
        String sku,

        @NotBlank(message = "Tên biến thể không được để trống")
        @Size(max = 160, message = "Tên biến thể tối đa 160 ký tự")
        String variantName,

        Map<String, Object> attributes,

        @NotNull(message = "Giá không được để trống")
        @DecimalMin(value = "0.0", inclusive = true, message = "Giá không được âm")
        BigDecimal price,

        @DecimalMin(value = "0.0", inclusive = true, message = "Giá so sánh không được âm")
        BigDecimal compareAtPrice,

        @NotNull(message = "Tồn kho không được để trống")
        @Min(value = 0, message = "Tồn kho không được âm")
        Integer stockQuantity,

        @Size(max = 500, message = "URL ảnh tối đa 500 ký tự")
        String imageUrl,

        Boolean active
) {
}
