package com.gearforge.payment;

public record PaymentInitResult(
        String paymentUrl,
        String transactionRef
) {
}
