package com.gearforge.admin;

import com.gearforge.admin.dto.AdminStatsResponse;
import com.gearforge.catalog.ProductRepository;
import com.gearforge.catalog.ProductVariant;
import com.gearforge.catalog.ProductVariantRepository;
import com.gearforge.common.dto.PageResponse;
import com.gearforge.common.exception.BadRequestException;
import com.gearforge.common.exception.ResourceNotFoundException;
import com.gearforge.order.Order;
import com.gearforge.order.OrderItem;
import com.gearforge.order.OrderItemRepository;
import com.gearforge.order.OrderRepository;
import com.gearforge.order.OrderStatus;
import com.gearforge.order.dto.OrderItemResponse;
import com.gearforge.order.dto.OrderResponse;
import com.gearforge.payment.PaymentMethod;
import com.gearforge.payment.PaymentStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminOrderService {

    private static final int LOW_STOCK_THRESHOLD = 5;
    private static final int MAX_PAGE_SIZE = 50;

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;

    @Transactional(readOnly = true)
    public AdminStatsResponse getStats() {
        long totalProducts = productRepository.count();
        long totalOrders = orderRepository.count();
        long pendingOrders = orderRepository.countByStatus(OrderStatus.PENDING);
        BigDecimal revenue = orderRepository.sumRevenue(PaymentStatus.PAID, OrderStatus.DELIVERED);
        long lowStockCount = productVariantRepository.countByStockQuantityLessThanEqual(LOW_STOCK_THRESHOLD);

        return new AdminStatsResponse(
                totalProducts,
                totalOrders,
                pendingOrders,
                revenue != null ? revenue : BigDecimal.ZERO,
                lowStockCount
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> listOrders(OrderStatus status, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageable = PageRequest.of(safePage, safeSize);

        Page<Order> ordersPage = status != null
                ? orderRepository.findByStatusOrderByCreatedAtDesc(status, pageable)
                : orderRepository.findAllByOrderByCreatedAtDesc(pageable);

        Page<OrderResponse> mapped = ordersPage.map(order -> {
            List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());
            return toOrderResponse(order, items);
        });

        return PageResponse.from(mapped);
    }

    @Transactional
    public OrderResponse updateOrderStatus(String orderCode, OrderStatus newStatus) {
        Order order = orderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + orderCode));

        OrderStatus currentStatus = order.getStatus();
        if (currentStatus == OrderStatus.DELIVERED || currentStatus == OrderStatus.CANCELLED) {
            throw new BadRequestException(
                    "Không thể cập nhật trạng thái cho đơn hàng đã ở trạng thái " + currentStatus
            );
        }

        List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());

        if (newStatus == OrderStatus.CANCELLED) {
            for (OrderItem item : items) {
                ProductVariant variant = item.getVariant();
                if (variant != null) {
                    variant.setStockQuantity(variant.getStockQuantity() + item.getQuantity());
                    productVariantRepository.save(variant);
                }
            }
        }

        if (newStatus == OrderStatus.DELIVERED
                && order.getPaymentMethod() == PaymentMethod.COD
                && order.getPaymentStatus() == PaymentStatus.UNPAID) {
            order.setPaymentStatus(PaymentStatus.PAID);
        }

        order.setStatus(newStatus);
        Order savedOrder = orderRepository.save(order);
        return toOrderResponse(savedOrder, items);
    }

    private OrderResponse toOrderResponse(Order order, List<OrderItem> items) {
        List<OrderItemResponse> itemResponses = items.stream()
                .map(item -> new OrderItemResponse(
                        item.getId(),
                        item.getVariant() != null ? item.getVariant().getId() : null,
                        item.getProductName(),
                        item.getVariantName(),
                        item.getSku(),
                        item.getUnitPrice(),
                        item.getQuantity(),
                        item.getLineTotal()
                ))
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getOrderCode(),
                order.getStatus(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getSubtotal(),
                order.getShippingFee(),
                order.getTotalAmount(),
                order.getShippingAddress(),
                order.getNote(),
                itemResponses,
                null,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
