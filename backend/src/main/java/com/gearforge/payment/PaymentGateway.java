package com.gearforge.payment;

import com.gearforge.order.Order;

public interface PaymentGateway {

    PaymentMethod getSupportedMethod();

    PaymentInitResult initiatePayment(Order order, String clientIp);
}
