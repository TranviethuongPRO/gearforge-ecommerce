package com.gearforge.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record SimulatePaymentRequest(
        @NotBlank(message = "Mã đơn hàng không được để trống")
        String orderCode,

        @NotNull(message = "Kết quả thanh toán không được để trống")
        Boolean success
) {
}
