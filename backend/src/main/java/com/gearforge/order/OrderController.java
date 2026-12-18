package com.gearforge.order;

import com.gearforge.auth.CustomUserDetails;
import com.gearforge.common.dto.ApiResponse;
import com.gearforge.common.dto.PageResponse;
import com.gearforge.order.dto.CreateOrderRequest;
import com.gearforge.order.dto.OrderResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<ApiResponse<OrderResponse>> createOrder(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody CreateOrderRequest request,
            HttpServletRequest servletRequest
    ) {
        String clientIp = extractClientIp(servletRequest);
        OrderResponse created = orderService.createOrder(principal.getId(), request, clientIp);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đặt hàng thành công", created));
    }

    @GetMapping
    public ApiResponse<PageResponse<OrderResponse>> getUserOrders(
            @AuthenticationPrincipal CustomUserDetails principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        Pageable pageable = PageRequest.of(safePage, safeSize);
        return ApiResponse.ok(orderService.getUserOrders(principal.getId(), pageable));
    }

    @GetMapping("/{orderCode}")
    public ApiResponse<OrderResponse> getOrderByCode(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable String orderCode
    ) {
        return ApiResponse.ok(orderService.getOrderByCode(principal.getId(), orderCode));
    }

    @PostMapping("/{orderCode}/cancel")
    public ApiResponse<OrderResponse> cancelOrder(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable String orderCode
    ) {
        return ApiResponse.ok("Đã hủy đơn hàng thành công", orderService.cancelOrder(principal.getId(), orderCode));
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String remoteAddr = request.getRemoteAddr();
        return (remoteAddr != null && !remoteAddr.isBlank()) ? remoteAddr : "127.0.0.1";
    }
}
