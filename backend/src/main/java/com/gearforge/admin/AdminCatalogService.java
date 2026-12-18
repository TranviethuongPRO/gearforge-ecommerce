package com.gearforge.admin;

import com.gearforge.admin.dto.AdminBrandRequest;
import com.gearforge.admin.dto.AdminCategoryRequest;
import com.gearforge.admin.dto.AdminProductRequest;
import com.gearforge.admin.dto.AdminProductResponse;
import com.gearforge.admin.dto.AdminVariantRequest;
import com.gearforge.catalog.Brand;
import com.gearforge.catalog.BrandRepository;
import com.gearforge.catalog.Category;
import com.gearforge.catalog.CategoryRepository;
import com.gearforge.catalog.Product;
import com.gearforge.catalog.ProductRepository;
import com.gearforge.catalog.ProductStatus;
import com.gearforge.catalog.ProductVariant;
import com.gearforge.catalog.ProductVariantRepository;
import com.gearforge.catalog.dto.BrandResponse;
import com.gearforge.catalog.dto.CategoryResponse;
import com.gearforge.catalog.dto.ProductVariantResponse;
import com.gearforge.common.dto.PageResponse;
import com.gearforge.common.exception.BadRequestException;
import com.gearforge.common.exception.ConflictException;
import com.gearforge.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminCatalogService {

    private static final int MAX_PAGE_SIZE = 50;

    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;

    @Transactional(readOnly = true)
    public PageResponse<AdminProductResponse> listAllProducts(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);

        Page<Product> productPage = productRepository.findAllByOrderByCreatedAtDesc(
                PageRequest.of(safePage, safeSize)
        );
        List<Product> products = productPage.getContent();

        Map<UUID, List<ProductVariant>> variantsByProduct = products.isEmpty()
                ? Map.of()
                : productVariantRepository.findByProductIdInOrderByPriceAsc(
                        products.stream().map(Product::getId).toList()
                ).stream().collect(Collectors.groupingBy(v -> v.getProduct().getId()));

        List<AdminProductResponse> items = products.stream()
                .map(p -> toAdminProductResponse(p, variantsByProduct.getOrDefault(p.getId(), List.of())))
                .toList();

        return new PageResponse<>(
                items,
                productPage.getNumber(),
                productPage.getSize(),
                productPage.getTotalElements(),
                productPage.getTotalPages(),
                productPage.isLast()
        );
    }

    @Transactional
    @CacheEvict(value = "product_detail", allEntries = true)
    public AdminProductResponse createProduct(AdminProductRequest request) {
        String normalizedSlug = request.slug().trim().toLowerCase();
        if (productRepository.existsBySlug(normalizedSlug)) {
            throw new ConflictException("Slug sản phẩm đã tồn tại: " + normalizedSlug);
        }

        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục ID: " + request.categoryId()));
        Brand brand = brandRepository.findById(request.brandId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thương hiệu ID: " + request.brandId()));

        Product product = Product.builder()
                .category(category)
                .brand(brand)
                .name(request.name().trim())
                .slug(normalizedSlug)
                .shortDescription(trimToNull(request.shortDescription()))
                .description(trimToNull(request.description()))
                .specs(request.specs() != null ? new LinkedHashMap<>(request.specs()) : new LinkedHashMap<>())
                .thumbnailUrl(trimToNull(request.thumbnailUrl()))
                .status(request.status() != null ? request.status() : ProductStatus.ACTIVE)
                .featured(Boolean.TRUE.equals(request.featured()))
                .build();

        Product savedProduct = productRepository.save(product);

        List<ProductVariant> savedVariants = new ArrayList<>();
        if (request.variants() != null && !request.variants().isEmpty()) {
            Set<String> seenSkus = new HashSet<>();
            List<ProductVariant> toSave = new ArrayList<>();
            for (AdminVariantRequest variantReq : request.variants()) {
                String normalizedSku = variantReq.sku().trim();
                if (!seenSkus.add(normalizedSku.toLowerCase())) {
                    throw new BadRequestException("SKU bị trùng trong danh sách biến thể: " + normalizedSku);
                }
                if (productVariantRepository.existsBySku(normalizedSku)) {
                    throw new ConflictException("SKU đã tồn tại: " + normalizedSku);
                }
                toSave.add(buildVariant(savedProduct, variantReq, normalizedSku));
            }
            savedVariants = productVariantRepository.saveAll(toSave);
        }

        return toAdminProductResponse(savedProduct, savedVariants);
    }

    @Transactional
    @CacheEvict(value = "product_detail", allEntries = true)
    public AdminProductResponse updateProduct(UUID id, AdminProductRequest request) {
        Product product = productRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm ID: " + id));

        String normalizedSlug = request.slug().trim().toLowerCase();
        if (productRepository.existsBySlugAndIdNot(normalizedSlug, id)) {
            throw new ConflictException("Slug sản phẩm đã tồn tại: " + normalizedSlug);
        }

        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục ID: " + request.categoryId()));
        Brand brand = brandRepository.findById(request.brandId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thương hiệu ID: " + request.brandId()));

        product.setCategory(category);
        product.setBrand(brand);
        product.setName(request.name().trim());
        product.setSlug(normalizedSlug);
        product.setShortDescription(trimToNull(request.shortDescription()));
        product.setDescription(trimToNull(request.description()));
        if (request.specs() != null) {
            product.setSpecs(new LinkedHashMap<>(request.specs()));
        }
        product.setThumbnailUrl(trimToNull(request.thumbnailUrl()));
        if (request.status() != null) {
            product.setStatus(request.status());
        }
        if (request.featured() != null) {
            product.setFeatured(request.featured());
        }

        Product saved = productRepository.save(product);
        List<ProductVariant> variants = productVariantRepository.findByProductIdOrderByPriceAsc(saved.getId());
        return toAdminProductResponse(saved, variants);
    }

    @Transactional
    @CacheEvict(value = "product_detail", allEntries = true)
    public AdminProductResponse archiveProduct(UUID id) {
        Product product = productRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm ID: " + id));

        product.setStatus(ProductStatus.ARCHIVED);
        Product saved = productRepository.save(product);
        List<ProductVariant> variants = productVariantRepository.findByProductIdOrderByPriceAsc(saved.getId());
        return toAdminProductResponse(saved, variants);
    }

    @Transactional
    @CacheEvict(value = "product_detail", allEntries = true)
    public ProductVariantResponse addVariant(UUID productId, AdminVariantRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm ID: " + productId));

        String normalizedSku = request.sku().trim();
        if (productVariantRepository.existsBySku(normalizedSku)) {
            throw new ConflictException("SKU đã tồn tại: " + normalizedSku);
        }

        ProductVariant variant = buildVariant(product, request, normalizedSku);
        ProductVariant saved = productVariantRepository.save(variant);
        return ProductVariantResponse.from(saved);
    }

    @Transactional
    @CacheEvict(value = "product_detail", allEntries = true)
    public ProductVariantResponse updateVariant(UUID variantId, AdminVariantRequest request) {
        ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy biến thể ID: " + variantId));

        String normalizedSku = request.sku().trim();
        if (productVariantRepository.existsBySkuAndIdNot(normalizedSku, variantId)) {
            throw new ConflictException("SKU đã tồn tại: " + normalizedSku);
        }

        variant.setSku(normalizedSku);
        variant.setVariantName(request.variantName().trim());
        if (request.attributes() != null) {
            variant.setAttributes(new LinkedHashMap<>(request.attributes()));
        }
        variant.setPrice(request.price());
        variant.setCompareAtPrice(request.compareAtPrice());
        variant.setStockQuantity(request.stockQuantity());
        variant.setImageUrl(trimToNull(request.imageUrl()));
        if (request.active() != null) {
            variant.setActive(request.active());
        }

        ProductVariant saved = productVariantRepository.save(variant);
        return ProductVariantResponse.from(saved);
    }

    @Transactional
    @CacheEvict(value = "categories", allEntries = true)
    public CategoryResponse createCategory(AdminCategoryRequest request) {
        String normalizedSlug = request.slug().trim().toLowerCase();
        if (categoryRepository.existsBySlug(normalizedSlug)) {
            throw new ConflictException("Slug danh mục đã tồn tại: " + normalizedSlug);
        }

        Category parent = null;
        if (request.parentId() != null) {
            parent = categoryRepository.findById(request.parentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục cha ID: " + request.parentId()));
        }

        Category category = Category.builder()
                .name(request.name().trim())
                .slug(normalizedSlug)
                .description(trimToNull(request.description()))
                .imageUrl(trimToNull(request.imageUrl()))
                .parent(parent)
                .displayOrder(request.displayOrder() != null ? request.displayOrder() : 0)
                .build();

        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    @CacheEvict(value = "brands", allEntries = true)
    public BrandResponse createBrand(AdminBrandRequest request) {
        String normalizedName = request.name().trim();
        String normalizedSlug = request.slug().trim().toLowerCase();

        if (brandRepository.existsBySlug(normalizedSlug)) {
            throw new ConflictException("Slug thương hiệu đã tồn tại: " + normalizedSlug);
        }
        if (brandRepository.existsByNameIgnoreCase(normalizedName)) {
            throw new ConflictException("Tên thương hiệu đã tồn tại: " + normalizedName);
        }

        Brand brand = Brand.builder()
                .name(normalizedName)
                .slug(normalizedSlug)
                .logoUrl(trimToNull(request.logoUrl()))
                .description(trimToNull(request.description()))
                .build();

        return BrandResponse.from(brandRepository.save(brand));
    }

    private ProductVariant buildVariant(Product product, AdminVariantRequest request, String normalizedSku) {
        return ProductVariant.builder()
                .product(product)
                .sku(normalizedSku)
                .variantName(request.variantName().trim())
                .attributes(request.attributes() != null ? new LinkedHashMap<>(request.attributes()) : new LinkedHashMap<>())
                .price(request.price())
                .compareAtPrice(request.compareAtPrice())
                .stockQuantity(request.stockQuantity())
                .imageUrl(trimToNull(request.imageUrl()))
                .active(request.active() == null || request.active())
                .build();
    }

    private AdminProductResponse toAdminProductResponse(Product product, List<ProductVariant> variants) {
        BigDecimal minPrice = variants.stream()
                .map(ProductVariant::getPrice)
                .min(Comparator.naturalOrder())
                .orElse(BigDecimal.ZERO);

        BigDecimal maxPrice = variants.stream()
                .map(ProductVariant::getPrice)
                .max(Comparator.naturalOrder())
                .orElse(BigDecimal.ZERO);

        int totalStock = variants.stream()
                .mapToInt(ProductVariant::getStockQuantity)
                .sum();

        List<ProductVariantResponse> variantResponses = variants.stream()
                .map(ProductVariantResponse::from)
                .toList();

        return new AdminProductResponse(
                product.getId(),
                product.getName(),
                product.getSlug(),
                product.getShortDescription(),
                product.getDescription(),
                product.getThumbnailUrl(),
                product.getStatus(),
                product.isFeatured(),
                product.getCategory().getId(),
                product.getCategory().getName(),
                product.getBrand().getId(),
                product.getBrand().getName(),
                product.getSpecs() != null ? new LinkedHashMap<>(product.getSpecs()) : Map.of(),
                minPrice,
                maxPrice,
                totalStock,
                variantResponses,
                product.getCreatedAt(),
                product.getUpdatedAt()
        );
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
