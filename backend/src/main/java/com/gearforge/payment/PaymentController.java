package com.gearforge.payment;

import com.gearforge.auth.CustomUserDetails;
import com.gearforge.common.dto.ApiResponse;
import com.gearforge.payment.dto.PaymentCallbackResponse;
import com.gearforge.payment.dto.SimulatePaymentRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @GetMapping("/vnpay/ipn")
    public Map<String, String> vnpayIpn(@RequestParam Map<String, String> params) {
        return paymentService.handleVnPayIpn(params);
    }

    @GetMapping("/vnpay/return")
    public ApiResponse<PaymentCallbackResponse> vnpayReturn(@RequestParam Map<String, String> params) {
        PaymentCallbackResponse result = paymentService.handleVnPayReturn(params);
        return ApiResponse.ok(result.message(), result);
    }

    @PostMapping("/vnpay/simulate")
    public ApiResponse<PaymentCallbackResponse> simulateVnPay(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody SimulatePaymentRequest request
    ) {
        PaymentCallbackResponse result = paymentService.simulateVnPayPayment(principal.getId(), request);
        return ApiResponse.ok(result.message(), result);
    }
}
