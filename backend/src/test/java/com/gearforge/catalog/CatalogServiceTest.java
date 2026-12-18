package com.gearforge.catalog;

import com.gearforge.catalog.dto.BrandResponse;
import com.gearforge.catalog.dto.CategoryResponse;
import com.gearforge.catalog.dto.ProductDetailResponse;
import com.gearforge.catalog.dto.ProductSummaryResponse;
import com.gearforge.common.dto.PageResponse;
import com.gearforge.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CatalogServiceTest {

    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private BrandRepository brandRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;
    @Mock
    private ProductImageRepository productImageRepository;

    @InjectMocks
    private CatalogService catalogService;

    private Category keyboardCategory;
    private Brand wootingBrand;
    private Product wootingProduct;
    private ProductVariant cheapVariant;
    private ProductVariant expensiveVariant;

    @BeforeEach
    void setUp() {
        keyboardCategory = Category.builder()
                .id(1L)
                .name("Bàn phím cơ")
                .slug("ban-phim-co")
                .displayOrder(1)
                .build();

        wootingBrand = Brand.builder()
                .id(1L)
                .name("Wooting")
                .slug("wooting")
                .build();

        wootingProduct = Product.builder()
                .id(UUID.randomUUID())
                .category(keyboardCategory)
                .brand(wootingBrand)
                .name("Wooting 60HE+ Rapid Trigger")
                .slug("wooting-60he-plus")
                .shortDescription("Hall Effect 60%")
                .description("Full description")
                .specs(Map.of("layout", "60%", "polling_rate", "8000Hz"))
                .thumbnailUrl("https://example.com/wooting.jpg")
                .status(ProductStatus.ACTIVE)
                .featured(true)
                .build();

        cheapVariant = ProductVariant.builder()
                .id(UUID.randomUUID())
                .product(wootingProduct)
                .sku("WT-60HE-L60")
                .variantName("Lekker L60")
                .attributes(Map.of("switch", "L60"))
                .price(new BigDecimal("4890000"))
                .compareAtPrice(new BigDecimal("5290000"))
                .stockQuantity(10)
                .active(true)
                .build();

        expensiveVariant = ProductVariant.builder()
                .id(UUID.randomUUID())
                .product(wootingProduct)
                .sku("WT-60HE-L45")
                .variantName("Lekker L45")
                .attributes(Map.of("switch", "L45"))
                .price(new BigDecimal("5090000"))
                .compareAtPrice(new BigDecimal("5490000"))
                .stockQuantity(5)
                .active(true)
                .build();
    }

    @Test
    void getCategoriesReturnsOrderedList() {
        when(categoryRepository.findAllByOrderByDisplayOrderAscNameAsc())
                .thenReturn(List.of(keyboardCategory));

        List<CategoryResponse> result = catalogService.getCategories();

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().slug()).isEqualTo("ban-phim-co");
        assertThat(result.getFirst().name()).isEqualTo("Bàn phím cơ");
    }

    @Test
    void getBrandsReturnsOrderedList() {
        when(brandRepository.findAllByOrderByNameAsc())
                .thenReturn(List.of(wootingBrand));

        List<BrandResponse> result = catalogService.getBrands();

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().slug()).isEqualTo("wooting");
    }

    @Test
    @SuppressWarnings("unchecked")
    void searchProductsAggregatesPriceRangeAndStock() {
        when(productRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(wootingProduct)));
        when(productVariantRepository.findByProductIdInAndActiveTrue(List.of(wootingProduct.getId())))
                .thenReturn(List.of(cheapVariant, expensiveVariant));

        PageResponse<ProductSummaryResponse> page = catalogService.searchProducts(
                "wooting", "ban-phim-co", "wooting",
                new BigDecimal("4000000"), new BigDecimal("6000000"),
                true, "newest", 0, 12
        );

        assertThat(page.totalElements()).isEqualTo(1);
        assertThat(page.content()).hasSize(1);
        ProductSummaryResponse summary = page.content().getFirst();
        assertThat(summary.minPrice()).isEqualByComparingTo("4890000");
        assertThat(summary.maxPrice()).isEqualByComparingTo("5090000");
        assertThat(summary.compareAtPrice()).isEqualByComparingTo("5290000");
        assertThat(summary.totalStock()).isEqualTo(15);
        assertThat(summary.brandSlug()).isEqualTo("wooting");
        assertThat(summary.categorySlug()).isEqualTo("ban-phim-co");
    }

    @Test
    @SuppressWarnings("unchecked")
    void searchProductsClampsPageAndSizeAndUsesUnsortedPageableForPriceSort() {
        when(productRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));

        catalogService.searchProducts(null, null, null, null, null, null, "price_asc", -2, 200);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(productRepository).findAll(any(Specification.class), pageableCaptor.capture());

        Pageable captured = pageableCaptor.getValue();
        assertThat(captured.getPageNumber()).isEqualTo(0);
        assertThat(captured.getPageSize()).isEqualTo(48);
        assertThat(captured.getSort().isUnsorted()).isTrue();
    }

    @Test
    void getProductBySlugReturnsDetailWithVariantsAndImages() {
        ProductImage img = ProductImage.builder()
                .id(10L)
                .product(wootingProduct)
                .imageUrl("https://example.com/wooting-1.jpg")
                .altText("Wooting 60HE+")
                .displayOrder(1)
                .build();

        when(productRepository.findBySlugAndStatus("wooting-60he-plus", ProductStatus.ACTIVE))
                .thenReturn(Optional.of(wootingProduct));
        when(productVariantRepository.findByProductIdAndActiveTrueOrderByPriceAsc(wootingProduct.getId()))
                .thenReturn(List.of(cheapVariant, expensiveVariant));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(wootingProduct.getId()))
                .thenReturn(List.of(img));

        ProductDetailResponse detail = catalogService.getProductBySlug("wooting-60he-plus");

        assertThat(detail.slug()).isEqualTo("wooting-60he-plus");
        assertThat(detail.specs()).containsEntry("polling_rate", "8000Hz");
        assertThat(detail.variants()).hasSize(2);
        assertThat(detail.images()).hasSize(1);
        assertThat(detail.minPrice()).isEqualByComparingTo("4890000");
        assertThat(detail.totalStock()).isEqualTo(15);
    }

    @Test
    void getProductBySlugThrowsWhenNotFound() {
        when(productRepository.findBySlugAndStatus("unknown-slug", ProductStatus.ACTIVE))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> catalogService.getProductBySlug("unknown-slug"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("unknown-slug");
    }
}
