import { api, type ApiResponse } from '../../lib/api';

export interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: number | null;
  displayOrder: number;
}

export interface BrandItem {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  description: string | null;
}

export interface ProductVariant {
  id: string;
  sku: string;
  variantName: string;
  attributes: Record<string, string | number | boolean>;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  imageUrl: string | null;
  active: boolean;
}

export interface ProductImage {
  id: number;
  imageUrl: string;
  altText: string | null;
  displayOrder: number;
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  thumbnailUrl: string | null;
  brandName: string;
  brandSlug: string;
  categoryName: string;
  categorySlug: string;
  minPrice: number;
  maxPrice: number;
  compareAtPrice: number | null;
  totalStock: number;
  featured: boolean;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  brandName: string;
  brandSlug: string;
  categoryName: string;
  categorySlug: string;
  featured: boolean;
  specs: Record<string, string | number | boolean>;
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  variants: ProductVariant[];
  images: ProductImage[];
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export type ProductSortOption = 'newest' | 'price_asc' | 'price_desc';

export interface ProductQueryParams {
  q?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  sort?: ProductSortOption;
  page?: number;
  size?: number;
}

export async function getCategories(): Promise<CategoryItem[]> {
  const res = await api.get<ApiResponse<CategoryItem[]>>('/categories');
  return res.data.data;
}

export async function getBrands(): Promise<BrandItem[]> {
  const res = await api.get<ApiResponse<BrandItem[]>>('/brands');
  return res.data.data;
}

export async function getProducts(
  params: ProductQueryParams = {},
): Promise<PageResponse<ProductSummary>> {
  const cleanParams: Record<string, string | number | boolean> = {};
  if (params.q && params.q.trim()) cleanParams.q = params.q.trim();
  if (params.category) cleanParams.category = params.category;
  if (params.brand) cleanParams.brand = params.brand;
  if (params.minPrice !== undefined) cleanParams.minPrice = params.minPrice;
  if (params.maxPrice !== undefined) cleanParams.maxPrice = params.maxPrice;
  if (params.featured !== undefined) cleanParams.featured = params.featured;
  if (params.sort) cleanParams.sort = params.sort;
  if (params.page !== undefined) cleanParams.page = params.page;
  if (params.size !== undefined) cleanParams.size = params.size;

  const res = await api.get<ApiResponse<PageResponse<ProductSummary>>>('/products', {
    params: cleanParams,
  });
  return res.data.data;
}

export async function getProductBySlug(slug: string): Promise<ProductDetail> {
  const res = await api.get<ApiResponse<ProductDetail>>(`/products/${encodeURIComponent(slug)}`);
  return res.data.data;
}
