package com.gearforge.cart;

import com.gearforge.cart.dto.AddToCartRequest;
import com.gearforge.cart.dto.CartItemResponse;
import com.gearforge.cart.dto.CartResponse;
import com.gearforge.catalog.Product;
import com.gearforge.catalog.ProductStatus;
import com.gearforge.catalog.ProductVariant;
import com.gearforge.catalog.ProductVariantRepository;
import com.gearforge.common.exception.BadRequestException;
import com.gearforge.common.exception.ResourceNotFoundException;
import com.gearforge.user.User;
import com.gearforge.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductVariantRepository productVariantRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public CartResponse getCart(UUID userId) {
        return cartRepository.findByUserId(userId)
                .map(cart -> buildCartResponse(cart.getId()))
                .orElseGet(() -> new CartResponse(List.of(), 0, BigDecimal.ZERO));
    }

    @Transactional
    public CartResponse addItem(UUID userId, AddToCartRequest request) {
        if (request.quantity() <= 0) {
            throw new BadRequestException("Số lượng phải lớn hơn 0");
        }

        ProductVariant variant = productVariantRepository.findById(request.variantId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiên bản sản phẩm"));

        validateVariantAvailable(variant);

        Cart cart = getOrCreateCart(userId);
        CartItem item = cartItemRepository.findByCartIdAndVariantId(cart.getId(), variant.getId())
                .orElse(null);

        int desiredQuantity = (item != null ? item.getQuantity() : 0) + request.quantity();
        if (desiredQuantity > variant.getStockQuantity()) {
            throw new BadRequestException(
                    "Số lượng vượt quá tồn kho hiện có (" + variant.getStockQuantity() + " sản phẩm)"
            );
        }

        if (item == null) {
            item = CartItem.builder()
                    .cart(cart)
                    .variant(variant)
                    .quantity(desiredQuantity)
                    .build();
        } else {
            item.setQuantity(desiredQuantity);
        }

        cartItemRepository.save(item);
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);

        return buildCartResponse(cart.getId());
    }

    @Transactional
    public CartResponse updateItemQuantity(UUID userId, UUID itemId, int quantity) {
        CartItem item = cartItemRepository.findByIdAndCartUserId(itemId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm trong giỏ hàng"));

        UUID cartId = item.getCart().getId();

        if (quantity <= 0) {
            cartItemRepository.delete(item);
            return buildCartResponse(cartId);
        }

        ProductVariant variant = item.getVariant();
        validateVariantAvailable(variant);

        if (quantity > variant.getStockQuantity()) {
            throw new BadRequestException(
                    "Số lượng vượt quá tồn kho hiện có (" + variant.getStockQuantity() + " sản phẩm)"
            );
        }

        item.setQuantity(quantity);
        cartItemRepository.save(item);

        Cart cart = item.getCart();
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);

        return buildCartResponse(cartId);
    }

    @Transactional
    public CartResponse removeItem(UUID userId, UUID itemId) {
        CartItem item = cartItemRepository.findByIdAndCartUserId(itemId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm trong giỏ hàng"));

        UUID cartId = item.getCart().getId();
        cartItemRepository.delete(item);
        return buildCartResponse(cartId);
    }

    @Transactional
    public void clearCart(UUID userId) {
        cartRepository.findByUserId(userId).ifPresent(cart -> {
            cartItemRepository.deleteByCartId(cart.getId());
            cart.setUpdatedAt(Instant.now());
            cartRepository.save(cart);
        });
    }

    private Cart getOrCreateCart(UUID userId) {
        return cartRepository.findByUserId(userId).orElseGet(() -> {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
            Cart newCart = Cart.builder()
                    .user(user)
                    .updatedAt(Instant.now())
                    .build();
            return cartRepository.save(newCart);
        });
    }

    private void validateVariantAvailable(ProductVariant variant) {
        Product product = variant.getProduct();
        if (!variant.isActive() || (product != null && product.getStatus() != ProductStatus.ACTIVE)) {
            throw new BadRequestException("Phiên bản sản phẩm hiện không còn kinh doanh");
        }
        if (variant.getStockQuantity() <= 0) {
            throw new BadRequestException("Phiên bản sản phẩm đã hết hàng");
        }
    }

    private CartResponse buildCartResponse(UUID cartId) {
        List<CartItem> items = cartItemRepository.findByCartIdOrderByCreatedAtAsc(cartId);
        List<CartItemResponse> responses = items.stream()
                .map(this::toItemResponse)
                .toList();

        int totalItems = responses.stream()
                .mapToInt(CartItemResponse::quantity)
                .sum();

        BigDecimal subtotal = responses.stream()
                .map(CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new CartResponse(responses, totalItems, subtotal);
    }

    private CartItemResponse toItemResponse(CartItem item) {
        ProductVariant variant = item.getVariant();
        Product product = variant.getProduct();
        BigDecimal unitPrice = variant.getPrice();
        BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
        String imageUrl = variant.getImageUrl() != null && !variant.getImageUrl().isBlank()
                ? variant.getImageUrl()
                : product.getThumbnailUrl();

        return new CartItemResponse(
                item.getId(),
                variant.getId(),
                product.getId(),
                product.getName(),
                product.getSlug(),
                variant.getVariantName(),
                variant.getSku(),
                imageUrl,
                unitPrice,
                item.getQuantity(),
                variant.getStockQuantity(),
                lineTotal
        );
    }
}
