package com.gearforge.payment;

import com.gearforge.order.Order;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.TreeMap;

@Component
public class VnPayPaymentGateway implements PaymentGateway {

    private static final DateTimeFormatter VNPAY_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final PaymentRepository paymentRepository;
    private final String tmnCode;
    private final String hashSecret;
    private final String payUrl;
    private final String returnUrl;

    public VnPayPaymentGateway(
            PaymentRepository paymentRepository,
            @Value("${app.vnpay.tmn-code:}") String tmnCode,
            @Value("${app.vnpay.hash-secret:}") String hashSecret,
            @Value("${app.vnpay.pay-url:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}") String payUrl,
            @Value("${app.vnpay.return-url:http://localhost:5173/payment/vnpay-return}") String returnUrl
    ) {
        this.paymentRepository = paymentRepository;
        this.tmnCode = tmnCode != null ? tmnCode.trim() : "";
        this.hashSecret = hashSecret != null ? hashSecret.trim() : "";
        this.payUrl = payUrl;
        this.returnUrl = returnUrl;
    }

    @Override
    public PaymentMethod getSupportedMethod() {
        return PaymentMethod.VNPAY;
    }

    public boolean isMockMode() {
        return tmnCode.isBlank() || hashSecret.isBlank();
    }

    @Override
    public PaymentInitResult initiatePayment(Order order, String clientIp) {
        String txnRef = order.getOrderCode();

        Payment payment = Payment.builder()
                .order(order)
                .provider(PaymentMethod.VNPAY)
                .transactionRef(txnRef)
                .amount(order.getTotalAmount())
                .status(PaymentRecordStatus.PENDING)
                .build();
        paymentRepository.save(payment);

        if (isMockMode()) {
            String mockUrl = returnUrl
                    + "?mock=true"
                    + "&orderCode=" + urlEncode(order.getOrderCode())
                    + "&txnRef=" + urlEncode(txnRef)
                    + "&amount=" + order.getTotalAmount().longValue();
            return new PaymentInitResult(mockUrl, txnRef);
        }

        String paymentUrl = buildPaymentUrl(order, txnRef, clientIp);
        return new PaymentInitResult(paymentUrl, txnRef);
    }

    public String buildPaymentUrl(Order order, String txnRef, String clientIp) {
        ZonedDateTime now = ZonedDateTime.now(VIETNAM_ZONE);
        long vnpAmount = order.getTotalAmount().multiply(BigDecimal.valueOf(100)).longValue();

        Map<String, String> params = new TreeMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", tmnCode);
        params.put("vnp_Amount", String.valueOf(vnpAmount));
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", txnRef);
        params.put("vnp_OrderInfo", "Thanh toan don hang " + order.getOrderCode());
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", returnUrl);
        params.put("vnp_IpAddr", (clientIp != null && !clientIp.isBlank()) ? clientIp : "127.0.0.1");
        params.put("vnp_CreateDate", now.format(VNPAY_DATE_FORMAT));
        params.put("vnp_ExpireDate", now.plusMinutes(15).format(VNPAY_DATE_FORMAT));

        String hashData = buildHashData(params);
        String secureHash = hmacSha512(hashSecret, hashData);

        return payUrl + "?" + hashData + "&vnp_SecureHash=" + secureHash;
    }

    public boolean verifySignature(Map<String, String> params) {
        if (params == null || hashSecret.isBlank()) {
            return false;
        }
        String receivedHash = params.get("vnp_SecureHash");
        if (receivedHash == null || receivedHash.isBlank()) {
            return false;
        }

        Map<String, String> sorted = new TreeMap<>();
        for (Map.Entry<String, String> entry : params.entrySet()) {
            String key = entry.getKey();
            String value = entry.getValue();
            if ("vnp_SecureHash".equals(key) || "vnp_SecureHashType".equals(key)) {
                continue;
            }
            if (value != null && !value.isBlank()) {
                sorted.put(key, value);
            }
        }

        String hashData = buildHashData(sorted);
        String expectedHash = hmacSha512(hashSecret, hashData);
        return MessageDigest.isEqual(
                expectedHash.toLowerCase().getBytes(StandardCharsets.UTF_8),
                receivedHash.toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }

    public String signParams(Map<String, String> params) {
        Map<String, String> sorted = new TreeMap<>();
        for (Map.Entry<String, String> entry : params.entrySet()) {
            String key = entry.getKey();
            String value = entry.getValue();
            if (!"vnp_SecureHash".equals(key) && !"vnp_SecureHashType".equals(key)
                    && value != null && !value.isBlank()) {
                sorted.put(key, value);
            }
        }
        return hmacSha512(hashSecret, buildHashData(sorted));
    }

    private String buildHashData(Map<String, String> sortedParams) {
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, String> entry : sortedParams.entrySet()) {
            if (!sb.isEmpty()) {
                sb.append('&');
            }
            sb.append(urlEncode(entry.getKey()))
                    .append('=')
                    .append(urlEncode(entry.getValue()));
        }
        return sb.toString();
    }

    private String urlEncode(String input) {
        return URLEncoder.encode(input, StandardCharsets.UTF_8);
    }

    public static String hmacSha512(String key, String data) {
        try {
            Mac hmac = Mac.getInstance("HmacSHA512");
            SecretKeySpec secretKey = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA512");
            hmac.init(secretKey);
            byte[] bytes = hmac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(bytes.length * 2);
            for (byte b : bytes) {
                hex.append(String.format("%02x", b & 0xff));
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể ký HMAC-SHA512 cho VNPay", ex);
        }
    }
}
