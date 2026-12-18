package com.gearforge.admin;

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
import com.gearforge.catalog.dto.ProductVariantResponse;
import com.gearforge.common.exception.BadRequestException;
import com.gearforge.common.exception.ConflictException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminCatalogServiceTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private BrandRepository brandRepository;

    @InjectMocks
    private AdminCatalogService adminCatalogService;

    private Category category;
    private Brand brand;

    @BeforeEach
    void setUp() {
        category = Category.builder()
                .id(1L)
                .name("Bàn phím cơ")
                .slug("ban-phim-co")
                .build();

        brand = Brand.builder()
                .id(2L)
                .name("Wooting")
                .slug("wooting")
                .build();
    }

    @Test
    void createProductWithVariantsSavesProductAndReturnsAggregatedSummary() {
        AdminVariantRequest v1 = new AdminVariantRequest(
                "WT-80HE-BLK",
                "Black Zinc",
                Map.of("color", "Black", "switch", "Lekker L60 v2"),
                new BigDecimal("5490000"),
                new BigDecimal("5990000"),
                12,
                "https://cdn.gearforge.vn/80he-blk.png",
                true
        );
        AdminVariantRequest v2 = new AdminVariantRequest(
                "WT-80HE-WHT",
                "White Ghost",
                Map.of("color", "White", "switch", "Lekker L45 v2"),
                new BigDecimal("5790000"),
                null,
                8,
                "https://cdn.gearforge.vn/80he-wht.png",
                true
        );
        AdminProductRequest request = new AdminProductRequest(
                1L,
                2L,
                "  Wooting 80HE  ",
                "  Wooting-80HE ",
                "Bàn phím Rapid Trigger 80%",
                "Mô tả chi tiết Wooting 80HE",
                Map.of("pollingRate", "8000Hz"),
                "https://cdn.gearforge.vn/80he.png",
                ProductStatus.ACTIVE,
                true,
                List.of(v1, v2)
        );

        when(productRepository.existsBySlug("wooting-80he")).thenReturn(false);
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(brandRepository.findById(2L)).thenReturn(Optional.of(brand));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> {
            Product p = inv.getArgument(0);
            p.setId(UUID.randomUUID());
            return p;
        });
        when(productVariantRepository.existsBySku("WT-80HE-BLK")).thenReturn(false);
        when(productVariantRepository.existsBySku("WT-80HE-WHT")).thenReturn(false);
        when(productVariantRepository.saveAll(anyList())).thenAnswer(inv -> {
            List<ProductVariant> list = inv.getArgument(0);
            list.forEach(v -> v.setId(UUID.randomUUID()));
            return list;
        });

        AdminProductResponse response = adminCatalogService.createProduct(request);

        assertThat(response.name()).isEqualTo("Wooting 80HE");
        assertThat(response.slug()).isEqualTo("wooting-80he");
        assertThat(response.status()).isEqualTo(ProductStatus.ACTIVE);
        assertThat(response.featured()).isTrue();
        assertThat(response.variants()).hasSize(2);
        assertThat(response.minPrice()).isEqualByComparingTo("5490000");
        assertThat(response.maxPrice()).isEqualByComparingTo("5790000");
        assertThat(response.totalStock()).isEqualTo(20);
        verify(productVariantRepository).saveAll(anyList());
    }

    @Test
    void createProductThrowsWhenDuplicateSkuInRequest() {
        AdminVariantRequest v1 = new AdminVariantRequest(
                "DUP-SKU", "Variant A", Map.of(), new BigDecimal("1000000"), null, 5, null, true
        );
        AdminVariantRequest v2 = new AdminVariantRequest(
                "dup-sku", "Variant B", Map.of(), new BigDecimal("1200000"), null, 3, null, true
        );
        AdminProductRequest request = new AdminProductRequest(
                1L, 2L, "Test Product", "test-product", null, null, null, null, null, false, List.of(v1, v2)
        );

        when(productRepository.existsBySlug("test-product")).thenReturn(false);
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(brandRepository.findById(2L)).thenReturn(Optional.of(brand));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> {
            Product p = inv.getArgument(0);
            p.setId(UUID.randomUUID());
            return p;
        });
        when(productVariantRepository.existsBySku("DUP-SKU")).thenReturn(false);

        assertThatThrownBy(() -> adminCatalogService.createProduct(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("SKU bị trùng");
    }

    @Test
    void updateVariantUpdatesFieldsSuccessfully() {
        UUID variantId = UUID.randomUUID();
        Product product = Product.builder()
                .id(UUID.randomUUID())
                .name("Wooting 60HE+")
                .slug("wooting-60he-plus")
                .category(category)
                .brand(brand)
                .status(ProductStatus.ACTIVE)
                .build();
        ProductVariant existing = ProductVariant.builder()
                .id(variantId)
                .product(product)
                .sku("WT-60HE-OLD")
                .variantName("Old Name")
                .price(new BigDecimal("4500000"))
                .stockQuantity(3)
                .active(true)
                .build();

        AdminVariantRequest request = new AdminVariantRequest(
                "WT-60HE-NEW",
                "Lekker L45",
                Map.of("switch", "L45"),
                new BigDecimal("4990000"),
                new BigDecimal("5290000"),
                15,
                "https://cdn.gearforge.vn/l45.png",
                false
        );

        when(productVariantRepository.findById(variantId)).thenReturn(Optional.of(existing));
        when(productVariantRepository.existsBySkuAndIdNot("WT-60HE-NEW", variantId)).thenReturn(false);
        when(productVariantRepository.save(any(ProductVariant.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductVariantResponse response = adminCatalogService.updateVariant(variantId, request);

        assertThat(response.sku()).isEqualTo("WT-60HE-NEW");
        assertThat(response.variantName()).isEqualTo("Lekker L45");
        assertThat(response.price()).isEqualByComparingTo("4990000");
        assertThat(response.compareAtPrice()).isEqualByComparingTo("5290000");
        assertThat(response.stockQuantity()).isEqualTo(15);
        assertThat(response.active()).isFalse();
        verify(productVariantRepository).save(existing);
    }

    @Test
    void updateVariantThrowsConflictWhenSkuBelongsToAnotherVariant() {
        UUID variantId = UUID.randomUUID();
        ProductVariant existing = ProductVariant.builder()
                .id(variantId)
                .sku("WT-60HE-OLD")
                .variantName("Old")
                .price(new BigDecimal("4500000"))
                .stockQuantity(5)
                .active(true)
                .build();

        AdminVariantRequest request = new AdminVariantRequest(
                "TAKEN-SKU", "New", Map.of(), new BigDecimal("4500000"), null, 5, null, true
        );

        when(productVariantRepository.findById(variantId)).thenReturn(Optional.of(existing));
        when(productVariantRepository.existsBySkuAndIdNot("TAKEN-SKU", variantId)).thenReturn(true);

        assertThatThrownBy(() -> adminCatalogService.updateVariant(variantId, request))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("TAKEN-SKU");
    }

    @Test
    void archiveProductMarksStatusArchived() {
        UUID productId = UUID.randomUUID();
        Product product = Product.builder()
                .id(productId)
                .name("Finalmouse ULX")
                .slug("finalmouse-ulx")
                .category(category)
                .brand(brand)
                .status(ProductStatus.ACTIVE)
                .build();

        when(productRepository.findWithDetailsById(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productVariantRepository.findByProductIdOrderByPriceAsc(productId)).thenReturn(List.of());

        AdminProductResponse response = adminCatalogService.archiveProduct(productId);

        assertThat(response.status()).isEqualTo(ProductStatus.ARCHIVED);
        assertThat(product.getStatus()).isEqualTo(ProductStatus.ARCHIVED);
        verify(productRepository).save(product);
    }
}
