package com.gearforge.admin;

import com.gearforge.admin.dto.AdminBrandRequest;
import com.gearforge.admin.dto.AdminCategoryRequest;
import com.gearforge.admin.dto.AdminProductRequest;
import com.gearforge.admin.dto.AdminProductResponse;
import com.gearforge.admin.dto.AdminVariantRequest;
import com.gearforge.catalog.dto.BrandResponse;
import com.gearforge.catalog.dto.CategoryResponse;
import com.gearforge.catalog.dto.ProductVariantResponse;
import com.gearforge.common.dto.ApiResponse;
import com.gearforge.common.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminProductController {

    private final AdminCatalogService adminCatalogService;

    @GetMapping("/products")
    public ApiResponse<PageResponse<AdminProductResponse>> listAllProducts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(adminCatalogService.listAllProducts(page, size));
    }

    @PostMapping("/products")
    public ResponseEntity<ApiResponse<AdminProductResponse>> createProduct(
            @Valid @RequestBody AdminProductRequest request
    ) {
        AdminProductResponse created = adminCatalogService.createProduct(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo sản phẩm thành công", created));
    }

    @PutMapping("/products/{id}")
    public ApiResponse<AdminProductResponse> updateProduct(
            @PathVariable UUID id,
            @Valid @RequestBody AdminProductRequest request
    ) {
        return ApiResponse.ok("Cập nhật sản phẩm thành công", adminCatalogService.updateProduct(id, request));
    }

    @DeleteMapping("/products/{id}")
    public ApiResponse<AdminProductResponse> archiveProduct(@PathVariable UUID id) {
        return ApiResponse.ok("Đã lưu trữ sản phẩm thành công", adminCatalogService.archiveProduct(id));
    }

    @PostMapping("/products/{id}/variants")
    public ResponseEntity<ApiResponse<ProductVariantResponse>> addVariant(
            @PathVariable UUID id,
            @Valid @RequestBody AdminVariantRequest request
    ) {
        ProductVariantResponse created = adminCatalogService.addVariant(id, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Thêm biến thể thành công", created));
    }

    @PutMapping("/variants/{variantId}")
    public ApiResponse<ProductVariantResponse> updateVariant(
            @PathVariable UUID variantId,
            @Valid @RequestBody AdminVariantRequest request
    ) {
        return ApiResponse.ok("Cập nhật biến thể thành công", adminCatalogService.updateVariant(variantId, request));
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<CategoryResponse>> createCategory(
            @Valid @RequestBody AdminCategoryRequest request
    ) {
        CategoryResponse created = adminCatalogService.createCategory(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo danh mục thành công", created));
    }

    @PostMapping("/brands")
    public ResponseEntity<ApiResponse<BrandResponse>> createBrand(
            @Valid @RequestBody AdminBrandRequest request
    ) {
        BrandResponse created = adminCatalogService.createBrand(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo thương hiệu thành công", created));
    }
}
