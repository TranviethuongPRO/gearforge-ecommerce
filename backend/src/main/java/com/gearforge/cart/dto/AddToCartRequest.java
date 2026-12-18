package com.gearforge.cart.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record AddToCartRequest(
        @NotNull(message = "Vui lòng chọn phiên bản sản phẩm")
        UUID variantId,

        @Min(value = 1, message = "Số lượng tối thiểu là 1")
        int quantity
) {
}
