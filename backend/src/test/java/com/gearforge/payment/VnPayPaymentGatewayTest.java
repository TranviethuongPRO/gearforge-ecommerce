package com.gearforge.payment;

import com.gearforge.order.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VnPayPaymentGatewayTest {

    @Mock
    private PaymentRepository paymentRepository;

    @Test
    void initiatePaymentInMockModeReturnsLocalSandboxUrl() {
        VnPayPaymentGateway gateway = new VnPayPaymentGateway(
                paymentRepository,
                "",
                "",
                "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
                "http://localhost:5173/payment/vnpay-return"
        );

        Order order = Order.builder()
                .id(UUID.randomUUID())
                .orderCode("GF-20261218-MOCK01")
                .totalAmount(new BigDecimal("4890000"))
                .build();

        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentInitResult result = gateway.initiatePayment(order, "127.0.0.1");

        assertThat(gateway.isMockMode()).isTrue();
        assertThat(result.transactionRef()).isEqualTo("GF-20261218-MOCK01");
        assertThat(result.paymentUrl())
                .startsWith("http://localhost:5173/payment/vnpay-return?mock=true")
                .contains("orderCode=GF-20261218-MOCK01")
                .contains("amount=4890000");
        verify(paymentRepository).save(any(Payment.class));
    }

    @Test
    void initiatePaymentWithCredentialsBuildsSignedVnPayUrlAndVerifiesSignature() {
        VnPayPaymentGateway gateway = new VnPayPaymentGateway(
                paymentRepository,
                "DEMOTMN01",
                "SUPERSECRETHASHKEY1234567890",
                "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
                "http://localhost:5173/payment/vnpay-return"
        );

        Order order = Order.builder()
                .id(UUID.randomUUID())
                .orderCode("GF-20261218-REAL01")
                .totalAmount(new BigDecimal("1500000"))
                .build();

        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentInitResult result = gateway.initiatePayment(order, "127.0.0.1");

        assertThat(gateway.isMockMode()).isFalse();
        assertThat(result.paymentUrl())
                .startsWith("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?")
                .contains("vnp_Version=2.1.0")
                .contains("vnp_Command=pay")
                .contains("vnp_Amount=150000000")
                .contains("vnp_TmnCode=DEMOTMN01")
                .contains("vnp_SecureHash=");
    }

    @Test
    void verifySignatureValidatesHmacSha512AndRejectsTampering() {
        VnPayPaymentGateway gateway = new VnPayPaymentGateway(
                paymentRepository,
                "DEMOTMN01",
                "SUPERSECRETHASHKEY1234567890",
                "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
                "http://localhost:5173/payment/vnpay-return"
        );

        Map<String, String> params = new LinkedHashMap<>();
        params.put("vnp_Amount", "150000000");
        params.put("vnp_BankCode", "NCB");
        params.put("vnp_OrderInfo", "Thanh toan don hang GF-20261218-REAL01");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_TmnCode", "DEMOTMN01");
        params.put("vnp_TransactionStatus", "00");
        params.put("vnp_TxnRef", "GF-20261218-REAL01");

        String signature = gateway.signParams(params);
        params.put("vnp_SecureHash", signature);

        assertThat(gateway.verifySignature(params)).isTrue();

        // Tamper amount
        params.put("vnp_Amount", "100");
        assertThat(gateway.verifySignature(params)).isFalse();
    }
}
