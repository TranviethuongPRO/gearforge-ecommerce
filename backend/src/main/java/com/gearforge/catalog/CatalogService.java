package com.gearforge.catalog;

import com.gearforge.catalog.dto.BrandResponse;
import com.gearforge.catalog.dto.CategoryResponse;
import com.gearforge.catalog.dto.ProductDetailResponse;
import com.gearforge.catalog.dto.ProductImageResponse;
import com.gearforge.catalog.dto.ProductSummaryResponse;
import com.gearforge.catalog.dto.ProductVariantResponse;
import com.gearforge.common.dto.PageResponse;
import com.gearforge.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CatalogService {

    private static final int MAX_PAGE_SIZE = 48;

    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final ProductImageRepository productImageRepository;

    @Cacheable("categories")
    @Transactional(readOnly = true)
    public List<CategoryResponse> getCategories() {
        return categoryRepository.findAllByOrderByDisplayOrderAscNameAsc()
                .stream()
                .map(CategoryResponse::from)
                .toList();
    }

    @Cacheable("brands")
    @Transactional(readOnly = true)
    public List<BrandResponse> getBrands() {
        return brandRepository.findAllByOrderByNameAsc()
                .stream()
                .map(BrandResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductSummaryResponse> searchProducts(
            String q,
            String categorySlug,
            String brandSlug,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean featured,
            String sort,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        String normalizedSort = (sort == null || sort.isBlank()) ? "newest" : sort.trim().toLowerCase();

        Pageable pageable = ("price_asc".equals(normalizedSort) || "price_desc".equals(normalizedSort))
                ? PageRequest.of(safePage, safeSize)
                : PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        Specification<Product> spec = ProductSpecification.filter(
                q, categorySlug, brandSlug, minPrice, maxPrice, featured, normalizedSort
        );

        Page<Product> productPage = productRepository.findAll(spec, pageable);
        List<Product> products = productPage.getContent();

        Map<UUID, List<ProductVariant>> variantsByProductId = products.isEmpty()
                ? Map.of()
                : productVariantRepository.findByProductIdInAndActiveTrue(
                        products.stream().map(Product::getId).toList()
                ).stream().collect(Collectors.groupingBy(v -> v.getProduct().getId()));

        List<ProductSummaryResponse> summaries = products.stream()
                .map(product -> toSummary(product, variantsByProductId.getOrDefault(product.getId(), List.of())))
                .toList();

        return new PageResponse<>(
                summaries,
                productPage.getNumber(),
                productPage.getSize(),
                productPage.getTotalElements(),
                productPage.getTotalPages(),
                productPage.isLast()
        );
    }

    @Cacheable(value = "product_detail", key = "#slug")
    @Transactional(readOnly = true)
    public ProductDetailResponse getProductBySlug(String slug) {
        Product product = productRepository.findBySlugAndStatus(slug, ProductStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm: " + slug));

        List<ProductVariant> activeVariants =
                productVariantRepository.findByProductIdAndActiveTrueOrderByPriceAsc(product.getId());
        List<ProductImage> images =
                productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(product.getId());

        PriceStockStats stats = computeStats(activeVariants);

        return new ProductDetailResponse(
                product.getId(),
                product.getName(),
                product.getSlug(),
                product.getShortDescription(),
                product.getDescription(),
                product.getThumbnailUrl(),
                product.getBrand().getName(),
                product.getBrand().getSlug(),
                product.getCategory().getName(),
                product.getCategory().getSlug(),
                product.isFeatured(),
                product.getSpecs() != null ? new LinkedHashMap<>(product.getSpecs()) : Map.of(),
                stats.minPrice(),
                stats.maxPrice(),
                stats.totalStock(),
                activeVariants.stream().map(ProductVariantResponse::from).toList(),
                images.stream().map(ProductImageResponse::from).toList()
        );
    }

    private ProductSummaryResponse toSummary(Product product, List<ProductVariant> variants) {
        PriceStockStats stats = computeStats(variants);
        return new ProductSummaryResponse(
                product.getId(),
                product.getName(),
                product.getSlug(),
                product.getShortDescription(),
                product.getThumbnailUrl(),
                product.getBrand().getName(),
                product.getBrand().getSlug(),
                product.getCategory().getName(),
                product.getCategory().getSlug(),
                stats.minPrice(),
                stats.maxPrice(),
                stats.compareAtPrice(),
                stats.totalStock(),
                product.isFeatured()
        );
    }

    private PriceStockStats computeStats(List<ProductVariant> variants) {
        if (variants == null || variants.isEmpty()) {
            return new PriceStockStats(BigDecimal.ZERO, BigDecimal.ZERO, null, 0);
        }

        ProductVariant cheapest = variants.stream()
                .min(Comparator.comparing(ProductVariant::getPrice))
                .orElse(variants.getFirst());

        BigDecimal minPrice = cheapest.getPrice();
        BigDecimal maxPrice = variants.stream()
                .map(ProductVariant::getPrice)
                .max(Comparator.naturalOrder())
                .orElse(minPrice);

        BigDecimal compareAt = (cheapest.getCompareAtPrice() != null
                && cheapest.getCompareAtPrice().compareTo(minPrice) > 0)
                ? cheapest.getCompareAtPrice()
                : null;

        int totalStock = variants.stream()
                .mapToInt(ProductVariant::getStockQuantity)
                .sum();

        return new PriceStockStats(minPrice, maxPrice, compareAt, totalStock);
    }

    private record PriceStockStats(
            BigDecimal minPrice,
            BigDecimal maxPrice,
            BigDecimal compareAtPrice,
            int totalStock
    ) {
    }
}
