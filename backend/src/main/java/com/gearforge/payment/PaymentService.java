package com.gearforge.payment;

import com.gearforge.catalog.ProductVariant;
import com.gearforge.catalog.ProductVariantRepository;
import com.gearforge.common.exception.BadRequestException;
import com.gearforge.common.exception.ResourceNotFoundException;
import com.gearforge.order.Order;
import com.gearforge.order.OrderItem;
import com.gearforge.order.OrderItemRepository;
import com.gearforge.order.OrderRepository;
import com.gearforge.order.OrderStatus;
import com.gearforge.payment.dto.PaymentCallbackResponse;
import com.gearforge.payment.dto.SimulatePaymentRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final VnPayPaymentGateway vnPayPaymentGateway;
    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductVariantRepository productVariantRepository;

    @Transactional
    public Map<String, String> handleVnPayIpn(Map<String, String> params) {
        if (!vnPayPaymentGateway.verifySignature(params)) {
            return Map.of("RspCode", "97", "Message", "Invalid Checksum");
        }

        String txnRef = params.get("vnp_TxnRef");
        if (txnRef == null || txnRef.isBlank()) {
            return Map.of("RspCode", "01", "Message", "Order not Found");
        }

        Payment payment = paymentRepository.findByTransactionRef(txnRef).orElse(null);
        if (payment == null) {
            return Map.of("RspCode", "01", "Message", "Order not Found");
        }

        if (!isAmountMatching(payment, params.get("vnp_Amount"))) {
            return Map.of("RspCode", "04", "Message", "Invalid Amount");
        }

        if (payment.getStatus() != PaymentRecordStatus.PENDING) {
            return Map.of("RspCode", "02", "Message", "Order already confirmed");
        }

        boolean success = isVnPaySuccess(params);
        applyPaymentOutcome(payment, success, new LinkedHashMap<>(params));

        return Map.of("RspCode", "00", "Message", "Confirm Success");
    }

    @Transactional
    public PaymentCallbackResponse handleVnPayReturn(Map<String, String> params) {
        if (!vnPayPaymentGateway.verifySignature(params)) {
            throw new BadRequestException("Chữ ký xác thực VNPay không hợp lệ");
        }

        String txnRef = params.get("vnp_TxnRef");
        if (txnRef == null || txnRef.isBlank()) {
            throw new BadRequestException("Thiếu mã giao dịch VNPay");
        }

        Payment payment = paymentRepository.findByTransactionRef(txnRef)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch thanh toán"));

        if (!isAmountMatching(payment, params.get("vnp_Amount"))) {
            throw new BadRequestException("Số tiền thanh toán không khớp với đơn hàng");
        }

        if (payment.getStatus() == PaymentRecordStatus.PENDING) {
            boolean success = isVnPaySuccess(params);
            applyPaymentOutcome(payment, success, new LinkedHashMap<>(params));
        }

        return toCallbackResponse(payment);
    }

    @Transactional
    public PaymentCallbackResponse simulateVnPayPayment(UUID userId, SimulatePaymentRequest request) {
        if (!vnPayPaymentGateway.isMockMode()) {
            throw new BadRequestException("Chế độ giả lập VNPay chỉ khả dụng khi chưa cấu hình merchant thực");
        }

        Order order = orderRepository.findByOrderCodeAndUserId(request.orderCode(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));

        if (order.getPaymentMethod() != PaymentMethod.VNPAY) {
            throw new BadRequestException("Đơn hàng không sử dụng phương thức thanh toán VNPay");
        }

        Payment payment = paymentRepository.findFirstByOrderIdOrderByCreatedAtDesc(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch thanh toán"));

        if (payment.getStatus() == PaymentRecordStatus.PENDING) {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("mock", true);
            payload.put("orderCode", order.getOrderCode());
            payload.put("simulatedSuccess", request.success());
            payload.put("simulatedAt", Instant.now().toString());
            applyPaymentOutcome(payment, Boolean.TRUE.equals(request.success()), payload);
        }

        return toCallbackResponse(payment);
    }

    private void applyPaymentOutcome(Payment payment, boolean success, Map<String, Object> rawPayload) {
        Order order = payment.getOrder();
        payment.setRawPayload(rawPayload);

        if (success) {
            payment.setStatus(PaymentRecordStatus.SUCCESS);
            payment.setPaidAt(Instant.now());
            order.setPaymentStatus(PaymentStatus.PAID);
            if (order.getStatus() == OrderStatus.PENDING) {
                order.setStatus(OrderStatus.CONFIRMED);
            }
        } else {
            payment.setStatus(PaymentRecordStatus.FAILED);
            order.setPaymentStatus(PaymentStatus.FAILED);
            if (order.getStatus() != OrderStatus.CANCELLED) {
                order.setStatus(OrderStatus.CANCELLED);
                restoreInventory(order.getId());
            }
        }

        paymentRepository.save(payment);
        orderRepository.save(order);
    }

    private void restoreInventory(UUID orderId) {
        List<OrderItem> items = orderItemRepository.findByOrderId(orderId);
        for (OrderItem item : items) {
            ProductVariant variant = item.getVariant();
            if (variant != null) {
                variant.setStockQuantity(variant.getStockQuantity() + item.getQuantity());
                productVariantRepository.save(variant);
            }
        }
    }

    private boolean isAmountMatching(Payment payment, String vnpAmountParam) {
        if (vnpAmountParam == null || vnpAmountParam.isBlank()) {
            return false;
        }
        try {
            long received = Long.parseLong(vnpAmountParam);
            long expected = payment.getAmount().multiply(BigDecimal.valueOf(100)).longValue();
            return received == expected;
        } catch (NumberFormatException ex) {
            return false;
        }
    }

    private boolean isVnPaySuccess(Map<String, String> params) {
        String responseCode = params.get("vnp_ResponseCode");
        String transactionStatus = params.get("vnp_TransactionStatus");
        return "00".equals(responseCode)
                && (transactionStatus == null || transactionStatus.isBlank() || "00".equals(transactionStatus));
    }

    private PaymentCallbackResponse toCallbackResponse(Payment payment) {
        Order order = payment.getOrder();
        boolean paid = payment.getStatus() == PaymentRecordStatus.SUCCESS;
        String message = paid
                ? "Thanh toán thành công. Đơn hàng đã được xác nhận."
                : "Thanh toán thất bại hoặc đã bị hủy. Đơn hàng đã được hủy và hoàn lại tồn kho.";
        return new PaymentCallbackResponse(
                order.getOrderCode(),
                payment.getTransactionRef(),
                payment.getStatus(),
                order.getStatus(),
                order.getPaymentStatus(),
                payment.getAmount(),
                message
        );
    }
}
