package com.gearforge.catalog;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class ProductSpecification {

    private ProductSpecification() {
    }

    public static Specification<Product> filter(
            String q,
            String categorySlug,
            String brandSlug,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean featured,
            String sort
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Always return ACTIVE products only
            predicates.add(cb.equal(root.get("status"), ProductStatus.ACTIVE));

            Join<Product, Brand> brandJoin = null;

            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                brandJoin = root.join("brand");
                Predicate nameLike = cb.like(cb.lower(root.get("name")), pattern);
                Predicate shortDescLike = cb.like(cb.lower(cb.coalesce(root.get("shortDescription"), "")), pattern);
                Predicate brandNameLike = cb.like(cb.lower(brandJoin.get("name")), pattern);
                predicates.add(cb.or(nameLike, shortDescLike, brandNameLike));
            }

            if (categorySlug != null && !categorySlug.isBlank()) {
                Join<Product, Category> categoryJoin = root.join("category");
                predicates.add(cb.equal(categoryJoin.get("slug"), categorySlug.trim()));
            }

            if (brandSlug != null && !brandSlug.isBlank()) {
                if (brandJoin == null) {
                    brandJoin = root.join("brand");
                }
                predicates.add(cb.equal(brandJoin.get("slug"), brandSlug.trim()));
            }

            if (featured != null) {
                predicates.add(cb.equal(root.get("featured"), featured));
            }

            if ((minPrice != null || maxPrice != null) && query != null) {
                Subquery<UUID> variantSubquery = query.subquery(UUID.class);
                Root<ProductVariant> variantRoot = variantSubquery.from(ProductVariant.class);
                List<Predicate> subPredicates = new ArrayList<>();
                subPredicates.add(cb.equal(variantRoot.get("product"), root));
                subPredicates.add(cb.isTrue(variantRoot.get("active")));
                if (minPrice != null) {
                    subPredicates.add(cb.greaterThanOrEqualTo(variantRoot.get("price"), minPrice));
                }
                if (maxPrice != null) {
                    subPredicates.add(cb.lessThanOrEqualTo(variantRoot.get("price"), maxPrice));
                }
                variantSubquery.select(variantRoot.get("id")).where(subPredicates.toArray(Predicate[]::new));
                predicates.add(cb.exists(variantSubquery));
            }

            // Apply price sorting via correlated MIN(price) subquery on non-count queries
            if (query != null && query.getResultType() != Long.class && query.getResultType() != long.class) {
                if ("price_asc".equalsIgnoreCase(sort) || "price_desc".equalsIgnoreCase(sort)) {
                    Subquery<BigDecimal> minPriceSubquery = query.subquery(BigDecimal.class);
                    Root<ProductVariant> variantRoot = minPriceSubquery.from(ProductVariant.class);
                    minPriceSubquery.select(cb.min(variantRoot.get("price")))
                            .where(
                                    cb.equal(variantRoot.get("product"), root),
                                    cb.isTrue(variantRoot.get("active"))
                            );
                    if ("price_asc".equalsIgnoreCase(sort)) {
                        query.orderBy(cb.asc(minPriceSubquery), cb.desc(root.get("createdAt")));
                    } else {
                        query.orderBy(cb.desc(minPriceSubquery), cb.desc(root.get("createdAt")));
                    }
                }
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
