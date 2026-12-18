package com.gearforge.catalog;

import com.gearforge.catalog.dto.BrandResponse;
import com.gearforge.catalog.dto.CategoryResponse;
import com.gearforge.catalog.dto.ProductDetailResponse;
import com.gearforge.catalog.dto.ProductSummaryResponse;
import com.gearforge.common.dto.ApiResponse;
import com.gearforge.common.dto.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService catalogService;

    @GetMapping("/categories")
    public ApiResponse<List<CategoryResponse>> getCategories() {
        return ApiResponse.ok(catalogService.getCategories());
    }

    @GetMapping("/brands")
    public ApiResponse<List<BrandResponse>> getBrands() {
        return ApiResponse.ok(catalogService.getBrands());
    }

    @GetMapping("/products")
    public ApiResponse<PageResponse<ProductSummaryResponse>> getProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ApiResponse.ok(
                catalogService.searchProducts(q, category, brand, minPrice, maxPrice, featured, sort, page, size)
        );
    }

    @GetMapping("/products/{slug}")
    public ApiResponse<ProductDetailResponse> getProductBySlug(@PathVariable String slug) {
        return ApiResponse.ok(catalogService.getProductBySlug(slug));
    }
}
