package com.gearforge.admin;

import com.gearforge.admin.dto.AdminStatsResponse;
import com.gearforge.catalog.ProductRepository;
import com.gearforge.catalog.ProductVariant;
import com.gearforge.catalog.ProductVariantRepository;
import com.gearforge.common.exception.BadRequestException;
import com.gearforge.common.exception.ResourceNotFoundException;
import com.gearforge.order.Order;
import com.gearforge.order.OrderItem;
import com.gearforge.order.OrderItemRepository;
import com.gearforge.order.OrderRepository;
import com.gearforge.order.OrderStatus;
import com.gearforge.order.dto.OrderResponse;
import com.gearforge.payment.PaymentMethod;
import com.gearforge.payment.PaymentStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminOrderServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderItemRepository orderItemRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;

    @InjectMocks
    private AdminOrderService adminOrderService;

    private Order codPendingOrder;
    private ProductVariant variant;
    private OrderItem orderItem;

    @BeforeEach
    void setUp() {
        codPendingOrder = Order.builder()
                .id(UUID.randomUUID())
                .orderCode("GF-20261218-ADM001")
                .status(OrderStatus.PENDING)
                .paymentMethod(PaymentMethod.COD)
                .paymentStatus(PaymentStatus.UNPAID)
                .subtotal(new BigDecimal("4890000"))
                .shippingFee(BigDecimal.ZERO)
                .totalAmount(new BigDecimal("4890000"))
                .build();

        variant = ProductVariant.builder()
                .id(UUID.randomUUID())
                .sku("WT-60HE-L60")
                .variantName("Lekker L60")
                .price(new BigDecimal("4890000"))
                .stockQuantity(5)
                .active(true)
                .build();

        orderItem = OrderItem.builder()
                .id(UUID.randomUUID())
                .order(codPendingOrder)
                .variant(variant)
                .productName("Wooting 60HE+")
                .variantName("Lekker L60")
                .sku("WT-60HE-L60")
                .unitPrice(new BigDecimal("4890000"))
                .quantity(2)
                .lineTotal(new BigDecimal("9780000"))
                .build();
    }

    @Test
    void updateOrderStatusTransitionsPendingToConfirmed() {
        when(orderRepository.findByOrderCode("GF-20261218-ADM001")).thenReturn(Optional.of(codPendingOrder));
        when(orderItemRepository.findByOrderId(codPendingOrder.getId())).thenReturn(List.of(orderItem));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderResponse response = adminOrderService.updateOrderStatus("GF-20261218-ADM001", OrderStatus.CONFIRMED);

        assertThat(response.status()).isEqualTo(OrderStatus.CONFIRMED);
        assertThat(response.paymentStatus()).isEqualTo(PaymentStatus.UNPAID);
        assertThat(variant.getStockQuantity()).isEqualTo(5);
        verify(productVariantRepository, never()).save(any());
    }

    @Test
    void updateOrderStatusToDeliveredAutoMarksCodOrderAsPaid() {
        codPendingOrder.setStatus(OrderStatus.SHIPPING);
        when(orderRepository.findByOrderCode("GF-20261218-ADM001")).thenReturn(Optional.of(codPendingOrder));
        when(orderItemRepository.findByOrderId(codPendingOrder.getId())).thenReturn(List.of(orderItem));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderResponse response = adminOrderService.updateOrderStatus("GF-20261218-ADM001", OrderStatus.DELIVERED);

        assertThat(response.status()).isEqualTo(OrderStatus.DELIVERED);
        assertThat(response.paymentStatus()).isEqualTo(PaymentStatus.PAID);
        verify(orderRepository).save(codPendingOrder);
    }

    @Test
    void updateOrderStatusToCancelledRestoresVariantStock() {
        when(orderRepository.findByOrderCode("GF-20261218-ADM001")).thenReturn(Optional.of(codPendingOrder));
        when(orderItemRepository.findByOrderId(codPendingOrder.getId())).thenReturn(List.of(orderItem));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderResponse response = adminOrderService.updateOrderStatus("GF-20261218-ADM001", OrderStatus.CANCELLED);

        assertThat(response.status()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(variant.getStockQuantity()).isEqualTo(7);
        verify(productVariantRepository).save(variant);
    }

    @Test
    void updateOrderStatusThrowsWhenOrderAlreadyDelivered() {
        codPendingOrder.setStatus(OrderStatus.DELIVERED);
        when(orderRepository.findByOrderCode("GF-20261218-ADM001")).thenReturn(Optional.of(codPendingOrder));

        assertThatThrownBy(() -> adminOrderService.updateOrderStatus("GF-20261218-ADM001", OrderStatus.CANCELLED))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("DELIVERED");

        verify(orderRepository, never()).save(any());
        verify(productVariantRepository, never()).save(any());
    }

    @Test
    void updateOrderStatusThrowsWhenOrderAlreadyCancelled() {
        codPendingOrder.setStatus(OrderStatus.CANCELLED);
        when(orderRepository.findByOrderCode("GF-20261218-ADM001")).thenReturn(Optional.of(codPendingOrder));

        assertThatThrownBy(() -> adminOrderService.updateOrderStatus("GF-20261218-ADM001", OrderStatus.CONFIRMED))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("CANCELLED");

        verify(orderRepository, never()).save(any());
    }

    @Test
    void updateOrderStatusThrowsWhenOrderNotFound() {
        when(orderRepository.findByOrderCode("GF-UNKNOWN")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> adminOrderService.updateOrderStatus("GF-UNKNOWN", OrderStatus.CONFIRMED))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void getStatsReturnsAggregatedMetrics() {
        when(productRepository.count()).thenReturn(24L);
        when(orderRepository.count()).thenReturn(15L);
        when(orderRepository.countByStatus(OrderStatus.PENDING)).thenReturn(3L);
        when(orderRepository.sumRevenue(PaymentStatus.PAID, OrderStatus.DELIVERED))
                .thenReturn(new BigDecimal("19560000"));
        when(productVariantRepository.countByStockQuantityLessThanEqual(5)).thenReturn(4L);

        AdminStatsResponse stats = adminOrderService.getStats();

        assertThat(stats.totalProducts()).isEqualTo(24L);
        assertThat(stats.totalOrders()).isEqualTo(15L);
        assertThat(stats.pendingOrders()).isEqualTo(3L);
        assertThat(stats.totalRevenue()).isEqualByComparingTo("19560000");
        assertThat(stats.lowStockVariantsCount()).isEqualTo(4L);
    }
}
