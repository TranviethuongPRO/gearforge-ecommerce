package com.gearforge.payment.dto;

import com.gearforge.order.OrderStatus;
import com.gearforge.payment.PaymentRecordStatus;
import com.gearforge.payment.PaymentStatus;

import java.math.BigDecimal;

public record PaymentCallbackResponse(
        String orderCode,
        String transactionRef,
        PaymentRecordStatus paymentRecordStatus,
        OrderStatus orderStatus,
        PaymentStatus paymentStatus,
        BigDecimal amount,
        String message
) {
}
