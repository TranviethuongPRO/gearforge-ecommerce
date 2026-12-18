package com.gearforge.cart;

import com.gearforge.auth.CustomUserDetails;
import com.gearforge.cart.dto.AddToCartRequest;
import com.gearforge.cart.dto.CartResponse;
import com.gearforge.cart.dto.UpdateCartItemRequest;
import com.gearforge.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @GetMapping
    public ApiResponse<CartResponse> getCart(@AuthenticationPrincipal CustomUserDetails principal) {
        return ApiResponse.ok(cartService.getCart(principal.getId()));
    }

    @PostMapping("/items")
    public ApiResponse<CartResponse> addItem(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody AddToCartRequest request
    ) {
        return ApiResponse.ok("Đã thêm vào giỏ hàng", cartService.addItem(principal.getId(), request));
    }

    @PatchMapping("/items/{id}")
    public ApiResponse<CartResponse> updateItemQuantity(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateCartItemRequest request
    ) {
        return ApiResponse.ok(
                "Đã cập nhật giỏ hàng",
                cartService.updateItemQuantity(principal.getId(), id, request.quantity())
        );
    }

    @DeleteMapping("/items/{id}")
    public ApiResponse<CartResponse> removeItem(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable UUID id
    ) {
        return ApiResponse.ok("Đã xóa khỏi giỏ hàng", cartService.removeItem(principal.getId(), id));
    }

    @DeleteMapping
    public ApiResponse<Void> clearCart(@AuthenticationPrincipal CustomUserDetails principal) {
        cartService.clearCart(principal.getId());
        return ApiResponse.ok("Đã xóa toàn bộ giỏ hàng", null);
    }
}
