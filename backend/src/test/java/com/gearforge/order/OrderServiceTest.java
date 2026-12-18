package com.gearforge.order;

import com.gearforge.cart.Cart;
import com.gearforge.cart.CartItem;
import com.gearforge.cart.CartItemRepository;
import com.gearforge.cart.CartRepository;
import com.gearforge.catalog.Product;
import com.gearforge.catalog.ProductStatus;
import com.gearforge.catalog.ProductVariant;
import com.gearforge.catalog.ProductVariantRepository;
import com.gearforge.common.exception.BadRequestException;
import com.gearforge.order.dto.CreateOrderRequest;
import com.gearforge.order.dto.OrderResponse;
import com.gearforge.order.dto.ShippingAddressRequest;
import com.gearforge.payment.PaymentGateway;
import com.gearforge.payment.PaymentInitResult;
import com.gearforge.payment.PaymentMethod;
import com.gearforge.payment.PaymentStatus;
import com.gearforge.user.AddressRepository;
import com.gearforge.user.User;
import com.gearforge.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderItemRepository orderItemRepository;
    @Mock
    private CartRepository cartRepository;
    @Mock
    private CartItemRepository cartItemRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;
    @Mock
    private AddressRepository addressRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PaymentGateway codGateway;
    @Mock
    private PaymentGateway vnpayGateway;

    private OrderService orderService;

    private UUID userId;
    private User user;
    private Cart cart;
    private Product product;
    private ProductVariant expensiveVariant;
    private ProductVariant cheapVariant;
    private ShippingAddressRequest shippingAddress;

    @BeforeEach
    void setUp() {
        when(codGateway.getSupportedMethod()).thenReturn(PaymentMethod.COD);
        when(vnpayGateway.getSupportedMethod()).thenReturn(PaymentMethod.VNPAY);

        orderService = new OrderService(
                orderRepository,
                orderItemRepository,
                cartRepository,
                cartItemRepository,
                productVariantRepository,
                addressRepository,
                userRepository,
                List.of(codGateway, vnpayGateway)
        );

        userId = UUID.randomUUID();
        user = User.builder()
                .id(userId)
                .email("buyer@gearforge.vn")
                .fullName("Nguyen Van A")
                .build();

        cart = Cart.builder()
                .id(UUID.randomUUID())
                .user(user)
                .build();

        product = Product.builder()
                .id(UUID.randomUUID())
                .name("Wooting 60HE+")
                .slug("wooting-60he-plus")
                .status(ProductStatus.ACTIVE)
                .build();

        expensiveVariant = ProductVariant.builder()
                .id(UUID.randomUUID())
                .product(product)
                .sku("WT-60HE-L60")
                .variantName("Lekker L60")
                .price(new BigDecimal("4890000"))
                .stockQuantity(10)
                .active(true)
                .build();

        cheapVariant = ProductVariant.builder()
                .id(UUID.randomUUID())
                .product(product)
                .sku("PAD-ARTISAN-M")
                .variantName("Medium")
                .price(new BigDecimal("950000"))
                .stockQuantity(4)
                .active(true)
                .build();

        shippingAddress = new ShippingAddressRequest(
                "Nguyen Van A",
                "0901234567",
                "TP. Hồ Chí Minh",
                "Quận 1",
                "Phường Bến Nghé",
                "123 Lê Lợi"
        );
    }

    @Test
    void createOrderCodDeductsStockAppliesFreeShippingAndClearsCart() {
        CartItem cartItem = CartItem.builder()
                .id(UUID.randomUUID())
                .cart(cart)
                .variant(expensiveVariant)
                .quantity(2)
                .build();

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(cartRepository.findByUserId(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCartIdOrderByCreatedAtAsc(cart.getId())).thenReturn(List.of(cartItem));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(UUID.randomUUID());
            return o;
        });
        when(orderItemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));
        when(codGateway.initiatePayment(any(Order.class), eq("127.0.0.1")))
                .thenReturn(new PaymentInitResult(null, "COD-REF"));

        CreateOrderRequest request = new CreateOrderRequest(null, shippingAddress, PaymentMethod.COD, "Giao giờ hành chính");
        OrderResponse response = orderService.createOrder(userId, request, "127.0.0.1");

        assertThat(expensiveVariant.getStockQuantity()).isEqualTo(8);
        assertThat(response.orderCode()).startsWith("GF-");
        assertThat(response.subtotal()).isEqualByComparingTo("9780000");
        assertThat(response.shippingFee()).isEqualByComparingTo("0");
        assertThat(response.totalAmount()).isEqualByComparingTo("9780000");
        assertThat(response.paymentMethod()).isEqualTo(PaymentMethod.COD);
        assertThat(response.paymentStatus()).isEqualTo(PaymentStatus.UNPAID);
        assertThat(response.paymentUrl()).isNull();

        verify(productVariantRepository).save(expensiveVariant);
        verify(cartItemRepository).deleteByCartId(cart.getId());
    }

    @Test
    void createOrderAppliesStandardShippingFeeWhenBelowFreeThreshold() {
        CartItem cartItem = CartItem.builder()
                .id(UUID.randomUUID())
                .cart(cart)
                .variant(cheapVariant)
                .quantity(1)
                .build();

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(cartRepository.findByUserId(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCartIdOrderByCreatedAtAsc(cart.getId())).thenReturn(List.of(cartItem));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(UUID.randomUUID());
            return o;
        });
        when(orderItemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));
        when(vnpayGateway.initiatePayment(any(Order.class), eq("127.0.0.1")))
                .thenReturn(new PaymentInitResult("http://localhost:5173/payment/vnpay-return?mock=true", "VNP-REF"));

        CreateOrderRequest request = new CreateOrderRequest(null, shippingAddress, PaymentMethod.VNPAY, null);
        OrderResponse response = orderService.createOrder(userId, request, "127.0.0.1");

        assertThat(cheapVariant.getStockQuantity()).isEqualTo(3);
        assertThat(response.subtotal()).isEqualByComparingTo("950000");
        assertThat(response.shippingFee()).isEqualByComparingTo("30000");
        assertThat(response.totalAmount()).isEqualByComparingTo("980000");
        assertThat(response.paymentUrl()).contains("vnpay-return");
    }

    @Test
    void createOrderThrowsWhenStockInsufficient() {
        CartItem cartItem = CartItem.builder()
                .id(UUID.randomUUID())
                .cart(cart)
                .variant(cheapVariant)
                .quantity(9)
                .build();

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(cartRepository.findByUserId(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCartIdOrderByCreatedAtAsc(cart.getId())).thenReturn(List.of(cartItem));

        CreateOrderRequest request = new CreateOrderRequest(null, shippingAddress, PaymentMethod.COD, null);

        assertThatThrownBy(() -> orderService.createOrder(userId, request, "127.0.0.1"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("chỉ còn 4");
        assertThat(cheapVariant.getStockQuantity()).isEqualTo(4);
    }

    @Test
    void cancelOrderPendingRestoresStockAndMarksCancelled() {
        Order order = Order.builder()
                .id(UUID.randomUUID())
                .orderCode("GF-20261218-ABC123")
                .user(user)
                .status(OrderStatus.PENDING)
                .paymentMethod(PaymentMethod.COD)
                .paymentStatus(PaymentStatus.UNPAID)
                .subtotal(new BigDecimal("4890000"))
                .shippingFee(BigDecimal.ZERO)
                .totalAmount(new BigDecimal("4890000"))
                .build();

        OrderItem orderItem = OrderItem.builder()
                .id(UUID.randomUUID())
                .order(order)
                .variant(expensiveVariant)
                .productName(product.getName())
                .variantName(expensiveVariant.getVariantName())
                .sku(expensiveVariant.getSku())
                .unitPrice(expensiveVariant.getPrice())
                .quantity(2)
                .lineTotal(new BigDecimal("9780000"))
                .build();

        when(orderRepository.findByOrderCodeAndUserId("GF-20261218-ABC123", userId))
                .thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderItemRepository.findByOrderId(order.getId())).thenReturn(List.of(orderItem));

        OrderResponse response = orderService.cancelOrder(userId, "GF-20261218-ABC123");

        assertThat(response.status()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(expensiveVariant.getStockQuantity()).isEqualTo(12);
        verify(productVariantRepository).save(expensiveVariant);
    }

    @Test
    void cancelOrderThrowsWhenNotPending() {
        Order confirmedOrder = Order.builder()
                .id(UUID.randomUUID())
                .orderCode("GF-20261218-CONF01")
                .user(user)
                .status(OrderStatus.CONFIRMED)
                .paymentMethod(PaymentMethod.VNPAY)
                .paymentStatus(PaymentStatus.PAID)
                .build();

        when(orderRepository.findByOrderCodeAndUserId("GF-20261218-CONF01", userId))
                .thenReturn(Optional.of(confirmedOrder));

        assertThatThrownBy(() -> orderService.cancelOrder(userId, "GF-20261218-CONF01"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("chờ xử lý");
    }
}
