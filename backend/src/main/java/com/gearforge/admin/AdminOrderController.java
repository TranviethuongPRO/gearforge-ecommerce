package com.gearforge.admin;

import com.gearforge.admin.dto.UpdateOrderStatusRequest;
import com.gearforge.common.dto.ApiResponse;
import com.gearforge.common.dto.PageResponse;
import com.gearforge.order.OrderStatus;
import com.gearforge.order.dto.OrderResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/orders")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminOrderController {

    private final AdminOrderService adminOrderService;

    @GetMapping
    public ApiResponse<PageResponse<OrderResponse>> listOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(adminOrderService.listOrders(status, page, size));
    }

    @PatchMapping("/{orderCode}/status")
    public ApiResponse<OrderResponse> updateOrderStatus(
            @PathVariable String orderCode,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        return ApiResponse.ok(
                "Cập nhật trạng thái đơn hàng thành công",
                adminOrderService.updateOrderStatus(orderCode, request.status())
        );
    }
}
