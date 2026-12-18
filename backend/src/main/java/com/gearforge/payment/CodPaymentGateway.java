package com.gearforge.payment;

import com.gearforge.order.Order;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CodPaymentGateway implements PaymentGateway {

    private final PaymentRepository paymentRepository;

    @Override
    public PaymentMethod getSupportedMethod() {
        return PaymentMethod.COD;
    }

    @Override
    public PaymentInitResult initiatePayment(Order order, String clientIp) {
        String txnRef = "COD-" + order.getOrderCode();
        Payment payment = Payment.builder()
                .order(order)
                .provider(PaymentMethod.COD)
                .transactionRef(txnRef)
                .amount(order.getTotalAmount())
                .status(PaymentRecordStatus.PENDING)
                .build();
        paymentRepository.save(payment);
        return new PaymentInitResult(null, txnRef);
    }
}
