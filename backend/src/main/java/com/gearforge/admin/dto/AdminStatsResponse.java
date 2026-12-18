package com.gearforge.admin.dto;

import java.math.BigDecimal;

public record AdminStatsResponse(
        long totalProducts,
        long totalOrders,
        long pendingOrders,
        BigDecimal totalRevenue,
        long lowStockVariantsCount
) {
}
