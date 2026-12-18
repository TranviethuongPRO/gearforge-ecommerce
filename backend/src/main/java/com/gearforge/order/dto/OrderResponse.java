package com.gearforge.order.dto;

import com.gearforge.order.OrderStatus;
import com.gearforge.payment.PaymentMethod;
import com.gearforge.payment.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record OrderResponse(
        UUID id,
        String orderCode,
        OrderStatus status,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        BigDecimal subtotal,
        BigDecimal shippingFee,
        BigDecimal totalAmount,
        Map<String, Object> shippingAddress,
        String note,
        List<OrderItemResponse> items,
        String paymentUrl,
        Instant createdAt,
        Instant updatedAt
) {
}
