package com.gearforge.catalog;

import com.gearforge.auth.JwtAuthenticationFilter;
import com.gearforge.auth.JwtService;
import com.gearforge.catalog.dto.BrandResponse;
import com.gearforge.catalog.dto.CategoryResponse;
import com.gearforge.catalog.dto.ProductDetailResponse;
import com.gearforge.catalog.dto.ProductImageResponse;
import com.gearforge.catalog.dto.ProductSummaryResponse;
import com.gearforge.catalog.dto.ProductVariantResponse;
import com.gearforge.common.config.SecurityConfig;
import com.gearforge.common.dto.PageResponse;
import com.gearforge.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CatalogController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class})
class CatalogControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CatalogService catalogService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void getCategoriesReturnsPublicList() throws Exception {
        when(catalogService.getCategories()).thenReturn(List.of(
                new CategoryResponse(1L, "Bàn phím cơ", "ban-phim-co", "Desc", null, null, 1)
        ));

        mockMvc.perform(get("/api/v1/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].slug").value("ban-phim-co"));
    }

    @Test
    void getBrandsReturnsPublicList() throws Exception {
        when(catalogService.getBrands()).thenReturn(List.of(
                new BrandResponse(1L, "Wooting", "wooting", null, "Hall Effect pioneer")
        ));

        mockMvc.perform(get("/api/v1/brands"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].slug").value("wooting"));
    }

    @Test
    void getProductsReturnsPaginatedSummaries() throws Exception {
        ProductSummaryResponse item = new ProductSummaryResponse(
                UUID.randomUUID(),
                "Wooting 60HE+",
                "wooting-60he-plus",
                "Rapid Trigger 60%",
                "https://example.com/wooting.jpg",
                "Wooting",
                "wooting",
                "Bàn phím cơ",
                "ban-phim-co",
                new BigDecimal("4890000"),
                new BigDecimal("5090000"),
                new BigDecimal("5290000"),
                30,
                true
        );

        when(catalogService.searchProducts(any(), any(), any(), any(), any(), any(), any(), anyInt(), anyInt()))
                .thenReturn(new PageResponse<>(List.of(item), 0, 12, 1, 1, true));

        mockMvc.perform(get("/api/v1/products")
                        .param("category", "ban-phim-co")
                        .param("sort", "price_asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].slug").value("wooting-60he-plus"))
                .andExpect(jsonPath("$.data.content[0].minPrice").value(4890000));
    }

    @Test
    void getProductBySlugReturnsDetail() throws Exception {
        ProductDetailResponse detail = new ProductDetailResponse(
                UUID.randomUUID(),
                "Wooting 60HE+",
                "wooting-60he-plus",
                "Rapid Trigger 60%",
                "Full description",
                "https://example.com/wooting.jpg",
                "Wooting",
                "wooting",
                "Bàn phím cơ",
                "ban-phim-co",
                true,
                Map.of("layout", "60%", "polling_rate", "8000Hz"),
                new BigDecimal("4890000"),
                new BigDecimal("5090000"),
                30,
                List.of(new ProductVariantResponse(
                        UUID.randomUUID(),
                        "WT-60HE-L60",
                        "Đen / Lekker L60",
                        Map.of("switch", "L60"),
                        new BigDecimal("4890000"),
                        new BigDecimal("5290000"),
                        18,
                        null,
                        true
                )),
                List.of(new ProductImageResponse(1L, "https://example.com/1.jpg", "Main", 1))
        );

        when(catalogService.getProductBySlug("wooting-60he-plus")).thenReturn(detail);

        mockMvc.perform(get("/api/v1/products/wooting-60he-plus"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.slug").value("wooting-60he-plus"))
                .andExpect(jsonPath("$.data.specs.polling_rate").value("8000Hz"))
                .andExpect(jsonPath("$.data.variants[0].sku").value("WT-60HE-L60"));
    }

    @Test
    void getProductBySlugReturns404WhenMissing() throws Exception {
        when(catalogService.getProductBySlug("not-found"))
                .thenThrow(new ResourceNotFoundException("Không tìm thấy sản phẩm: not-found"));

        mockMvc.perform(get("/api/v1/products/not-found"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }
}
