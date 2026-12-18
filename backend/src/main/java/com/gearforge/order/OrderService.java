package com.gearforge.order;

import com.gearforge.cart.Cart;
import com.gearforge.cart.CartItem;
import com.gearforge.cart.CartItemRepository;
import com.gearforge.cart.CartRepository;
import com.gearforge.catalog.Product;
import com.gearforge.catalog.ProductStatus;
import com.gearforge.catalog.ProductVariant;
import com.gearforge.catalog.ProductVariantRepository;
import com.gearforge.common.dto.PageResponse;
import com.gearforge.common.exception.BadRequestException;
import com.gearforge.common.exception.ResourceNotFoundException;
import com.gearforge.order.dto.CreateOrderRequest;
import com.gearforge.order.dto.OrderItemResponse;
import com.gearforge.order.dto.OrderResponse;
import com.gearforge.order.dto.ShippingAddressRequest;
import com.gearforge.payment.PaymentGateway;
import com.gearforge.payment.PaymentInitResult;
import com.gearforge.payment.PaymentMethod;
import com.gearforge.payment.PaymentStatus;
import com.gearforge.user.Address;
import com.gearforge.user.AddressRepository;
import com.gearforge.user.User;
import com.gearforge.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OrderService {

    public static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("2000000");
    public static final BigDecimal STANDARD_SHIPPING_FEE = new BigDecimal("30000");

    private static final DateTimeFormatter ORDER_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final String ORDER_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductVariantRepository productVariantRepository;
    private final AddressRepository addressRepository;
    private final UserRepository userRepository;
    private final Map<PaymentMethod, PaymentGateway> paymentGatewayMap;

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductVariantRepository productVariantRepository,
            AddressRepository addressRepository,
            UserRepository userRepository,
            List<PaymentGateway> paymentGateways
    ) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productVariantRepository = productVariantRepository;
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
        this.paymentGatewayMap = paymentGateways.stream()
                .collect(Collectors.toMap(PaymentGateway::getSupportedMethod, Function.identity()));
    }

    @Transactional
    public OrderResponse createOrder(UUID userId, CreateOrderRequest request, String clientIp) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));

        Map<String, Object> shippingAddress = resolveShippingAddress(userId, request);

        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new BadRequestException("Giỏ hàng của bạn đang trống"));

        List<CartItem> cartItems = cartItemRepository.findByCartIdOrderByCreatedAtAsc(cart.getId());
        if (cartItems.isEmpty()) {
            throw new BadRequestException("Giỏ hàng của bạn đang trống");
        }

        PaymentGateway gateway = paymentGatewayMap.get(request.paymentMethod());
        if (gateway == null) {
            throw new BadRequestException("Phương thức thanh toán chưa được hỗ trợ: " + request.paymentMethod());
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        List<OrderItem> orderItems = new ArrayList<>();

        for (CartItem cartItem : cartItems) {
            ProductVariant variant = cartItem.getVariant();
            Product product = variant.getProduct();

            if (!variant.isActive() || (product != null && product.getStatus() != ProductStatus.ACTIVE)) {
                throw new BadRequestException("Sản phẩm \"" + (product != null ? product.getName() : variant.getSku()) + "\" hiện không còn kinh doanh");
            }
            if (variant.getStockQuantity() < cartItem.getQuantity()) {
                throw new BadRequestException(
                        "Sản phẩm \"" + (product != null ? product.getName() : variant.getVariantName())
                                + " (" + variant.getVariantName() + ")\" chỉ còn "
                                + variant.getStockQuantity() + " sản phẩm trong kho"
                );
            }

            variant.setStockQuantity(variant.getStockQuantity() - cartItem.getQuantity());
            productVariantRepository.save(variant);

            BigDecimal unitPrice = variant.getPrice();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(cartItem.getQuantity()));
            subtotal = subtotal.add(lineTotal);

            orderItems.add(OrderItem.builder()
                    .variant(variant)
                    .productName(product != null ? product.getName() : variant.getVariantName())
                    .variantName(variant.getVariantName())
                    .sku(variant.getSku())
                    .unitPrice(unitPrice)
                    .quantity(cartItem.getQuantity())
                    .lineTotal(lineTotal)
                    .build());
        }

        BigDecimal shippingFee = calculateShippingFee(subtotal);
        BigDecimal totalAmount = subtotal.add(shippingFee);

        Order order = Order.builder()
                .orderCode(generateOrderCode())
                .user(user)
                .status(OrderStatus.PENDING)
                .paymentMethod(request.paymentMethod())
                .paymentStatus(PaymentStatus.UNPAID)
                .subtotal(subtotal)
                .shippingFee(shippingFee)
                .totalAmount(totalAmount)
                .shippingAddress(shippingAddress)
                .note(request.note() != null && !request.note().isBlank() ? request.note().trim() : null)
                .build();

        Order savedOrder = orderRepository.save(order);

        for (OrderItem item : orderItems) {
            item.setOrder(savedOrder);
        }
        List<OrderItem> savedItems = orderItemRepository.saveAll(orderItems);
        savedOrder.setItems(savedItems);

        PaymentInitResult paymentResult = gateway.initiatePayment(savedOrder, clientIp);

        cartItemRepository.deleteByCartId(cart.getId());
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);

        return toOrderResponse(savedOrder, savedItems, paymentResult.paymentUrl());
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> getUserOrders(UUID userId, Pageable pageable) {
        Page<Order> ordersPage = orderRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        Page<OrderResponse> mapped = ordersPage.map(order -> {
            List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());
            return toOrderResponse(order, items, null);
        });
        return PageResponse.from(mapped);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderByCode(UUID userId, String orderCode) {
        Order order = orderRepository.findByOrderCodeAndUserId(orderCode, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + orderCode));
        List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());
        return toOrderResponse(order, items, null);
    }

    @Transactional
    public OrderResponse cancelOrder(UUID userId, String orderCode) {
        Order order = orderRepository.findByOrderCodeAndUserId(orderCode, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + orderCode));

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BadRequestException("Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xử lý");
        }

        order.setStatus(OrderStatus.CANCELLED);
        Order savedOrder = orderRepository.save(order);

        List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());
        for (OrderItem item : items) {
            ProductVariant variant = item.getVariant();
            if (variant != null) {
                variant.setStockQuantity(variant.getStockQuantity() + item.getQuantity());
                productVariantRepository.save(variant);
            }
        }

        return toOrderResponse(savedOrder, items, null);
    }

    public BigDecimal calculateShippingFee(BigDecimal subtotal) {
        if (subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0) {
            return BigDecimal.ZERO;
        }
        return STANDARD_SHIPPING_FEE;
    }

    private Map<String, Object> resolveShippingAddress(UUID userId, CreateOrderRequest request) {
        if (request.addressId() != null) {
            Address address = addressRepository.findByIdAndUserId(request.addressId(), userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ giao hàng"));
            return toAddressMap(
                    address.getRecipientName(),
                    address.getPhone(),
                    address.getProvince(),
                    address.getDistrict(),
                    address.getWard(),
                    address.getStreetAddress()
            );
        }

        ShippingAddressRequest inline = request.shippingAddress();
        if (inline == null) {
            throw new BadRequestException("Vui lòng chọn hoặc nhập địa chỉ giao hàng");
        }

        return toAddressMap(
                inline.recipientName().trim(),
                inline.phone().trim(),
                inline.province().trim(),
                inline.district().trim(),
                inline.ward().trim(),
                inline.streetAddress().trim()
        );
    }

    private Map<String, Object> toAddressMap(
            String recipientName,
            String phone,
            String province,
            String district,
            String ward,
            String streetAddress
    ) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("recipientName", recipientName);
        map.put("phone", phone);
        map.put("province", province);
        map.put("district", district);
        map.put("ward", ward);
        map.put("streetAddress", streetAddress);
        return map;
    }

    private String generateOrderCode() {
        String datePart = LocalDate.now(ZoneOffset.UTC).format(ORDER_DATE_FORMAT);
        StringBuilder suffix = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            suffix.append(ORDER_CODE_CHARS.charAt(RANDOM.nextInt(ORDER_CODE_CHARS.length())));
        }
        return "GF-" + datePart + "-" + suffix;
    }

    private OrderResponse toOrderResponse(Order order, List<OrderItem> items, String paymentUrl) {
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
                paymentUrl,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
