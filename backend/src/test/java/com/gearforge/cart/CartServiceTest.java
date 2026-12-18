package com.gearforge.cart;

import com.gearforge.cart.dto.AddToCartRequest;
import com.gearforge.cart.dto.CartResponse;
import com.gearforge.catalog.Product;
import com.gearforge.catalog.ProductStatus;
import com.gearforge.catalog.ProductVariant;
import com.gearforge.catalog.ProductVariantRepository;
import com.gearforge.common.exception.BadRequestException;
import com.gearforge.user.User;
import com.gearforge.user.UserRepository;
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
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartRepository cartRepository;
    @Mock
    private CartItemRepository cartItemRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private CartService cartService;

    private UUID userId;
    private User user;
    private Cart cart;
    private Product product;
    private ProductVariant variant;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        user = User.builder()
                .id(userId)
                .email("gamer@gearforge.vn")
                .fullName("Gear Gamer")
                .build();

        cart = Cart.builder()
                .id(UUID.randomUUID())
                .user(user)
                .build();

        product = Product.builder()
                .id(UUID.randomUUID())
                .name("Wooting 60HE+")
                .slug("wooting-60he-plus")
                .thumbnailUrl("https://example.com/wooting.jpg")
                .status(ProductStatus.ACTIVE)
                .build();

        variant = ProductVariant.builder()
                .id(UUID.randomUUID())
                .product(product)
                .sku("WT-60HE-L60")
                .variantName("Lekker L60")
                .price(new BigDecimal("4890000"))
                .stockQuantity(5)
                .active(true)
                .build();
    }

    @Test
    void getCartReturnsEmptyWhenUserHasNoCart() {
        when(cartRepository.findByUserId(userId)).thenReturn(Optional.empty());

        CartResponse response = cartService.getCart(userId);

        assertThat(response.items()).isEmpty();
        assertThat(response.totalItems()).isZero();
        assertThat(response.subtotal()).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @Test
    void addItemCreatesCartAndCalculatesSubtotal() {
        CartItem savedItem = CartItem.builder()
                .id(UUID.randomUUID())
                .cart(cart)
                .variant(variant)
                .quantity(2)
                .build();

        when(productVariantRepository.findById(variant.getId())).thenReturn(Optional.of(variant));
        when(cartRepository.findByUserId(userId)).thenReturn(Optional.empty());
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(cartRepository.save(any(Cart.class))).thenReturn(cart);
        when(cartItemRepository.findByCartIdAndVariantId(cart.getId(), variant.getId())).thenReturn(Optional.empty());
        when(cartItemRepository.save(any(CartItem.class))).thenReturn(savedItem);
        when(cartItemRepository.findByCartIdOrderByCreatedAtAsc(cart.getId())).thenReturn(List.of(savedItem));

        CartResponse response = cartService.addItem(userId, new AddToCartRequest(variant.getId(), 2));

        assertThat(response.totalItems()).isEqualTo(2);
        assertThat(response.subtotal()).isEqualByComparingTo("9780000");
        assertThat(response.items()).hasSize(1);
        assertThat(response.items().getFirst().sku()).isEqualTo("WT-60HE-L60");
    }

    @Test
    void addItemThrowsWhenQuantityExceedsStock() {
        CartItem existing = CartItem.builder()
                .id(UUID.randomUUID())
                .cart(cart)
                .variant(variant)
                .quantity(4)
                .build();

        when(productVariantRepository.findById(variant.getId())).thenReturn(Optional.of(variant));
        when(cartRepository.findByUserId(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCartIdAndVariantId(cart.getId(), variant.getId())).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> cartService.addItem(userId, new AddToCartRequest(variant.getId(), 2)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("tồn kho");
    }

    @Test
    void addItemThrowsWhenVariantInactive() {
        variant.setActive(false);
        when(productVariantRepository.findById(variant.getId())).thenReturn(Optional.of(variant));

        assertThatThrownBy(() -> cartService.addItem(userId, new AddToCartRequest(variant.getId(), 1)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("không còn kinh doanh");
    }

    @Test
    void updateItemQuantityDeletesWhenZeroOrLess() {
        CartItem existing = CartItem.builder()
                .id(UUID.randomUUID())
                .cart(cart)
                .variant(variant)
                .quantity(2)
                .build();

        when(cartItemRepository.findByIdAndCartUserId(existing.getId(), userId)).thenReturn(Optional.of(existing));
        when(cartItemRepository.findByCartIdOrderByCreatedAtAsc(cart.getId())).thenReturn(List.of());

        CartResponse response = cartService.updateItemQuantity(userId, existing.getId(), 0);

        verify(cartItemRepository).delete(existing);
        assertThat(response.items()).isEmpty();
        assertThat(response.totalItems()).isZero();
    }

    @Test
    void updateItemQuantityThrowsWhenExceedsStock() {
        CartItem existing = CartItem.builder()
                .id(UUID.randomUUID())
                .cart(cart)
                .variant(variant)
                .quantity(1)
                .build();

        when(cartItemRepository.findByIdAndCartUserId(existing.getId(), userId)).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> cartService.updateItemQuantity(userId, existing.getId(), 10))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("tồn kho");
    }
}
