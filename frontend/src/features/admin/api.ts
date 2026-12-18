import axios from 'axios';
import { api, type ApiResponse } from '../../lib/api';
import type {
  BrandItem,
  CategoryItem,
  PageResponse,
  ProductVariant,
} from '../catalog/api';
import type { Order, OrderStatus } from '../orders/api';

export type ProductStatus = 'ACTIVE' | 'DRAFT' | 'ARCHIVED';

export interface AdminStatsResponse {
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  lowStockVariantsCount: number;
}

export interface AdminProductResponse {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  status: ProductStatus;
  featured: boolean;
  categoryId: number;
  categoryName: string;
  brandId: number;
  brandName: string;
  specs: Record<string, unknown>;
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  variants: ProductVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminVariantRequest {
  sku: string;
  variantName: string;
  attributes?: Record<string, unknown>;
  price: number;
  compareAtPrice?: number | null;
  stockQuantity: number;
  imageUrl?: string | null;
  active?: boolean;
}

export interface AdminProductRequest {
  categoryId: number;
  brandId: number;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description?: string | null;
  specs?: Record<string, unknown>;
  thumbnailUrl?: string | null;
  status?: ProductStatus;
  featured?: boolean;
  variants?: AdminVariantRequest[];
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus;
}

export interface AdminCategoryRequest {
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: number | null;
  displayOrder?: number;
}

export interface AdminBrandRequest {
  name: string;
  slug: string;
  logoUrl?: string | null;
  description?: string | null;
}

export interface AdminOrderQueryParams {
  status?: OrderStatus;
  page?: number;
  size?: number;
}

export const PRODUCT_STATUS_META: Record<
  ProductStatus,
  { label: string; className: string }
> = {
  ACTIVE: {
    label: 'Đang bán',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  DRAFT: {
    label: 'Bản nháp',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  ARCHIVED: {
    label: 'Đã lưu trữ',
    className: 'border-slate-700 bg-slate-800/80 text-slate-400',
  },
};

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) {
      return data.message;
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export async function getAdminStats(): Promise<AdminStatsResponse> {
  const res = await api.get<ApiResponse<AdminStatsResponse>>('/admin/stats');
  return res.data.data;
}

export async function getAdminProducts(
  page = 0,
  size = 20,
): Promise<PageResponse<AdminProductResponse>> {
  const res = await api.get<ApiResponse<PageResponse<AdminProductResponse>>>(
    '/admin/products',
    { params: { page, size } },
  );
  return res.data.data;
}

export async function createAdminProduct(
  payload: AdminProductRequest,
): Promise<AdminProductResponse> {
  const res = await api.post<ApiResponse<AdminProductResponse>>(
    '/admin/products',
    payload,
  );
  return res.data.data;
}

export async function updateAdminProduct(
  id: string,
  payload: AdminProductRequest,
): Promise<AdminProductResponse> {
  const res = await api.put<ApiResponse<AdminProductResponse>>(
    `/admin/products/${encodeURIComponent(id)}`,
    payload,
  );
  return res.data.data;
}

export async function archiveAdminProduct(
  id: string,
): Promise<AdminProductResponse> {
  const res = await api.delete<ApiResponse<AdminProductResponse>>(
    `/admin/products/${encodeURIComponent(id)}`,
  );
  return res.data.data;
}

export async function addAdminVariant(
  productId: string,
  payload: AdminVariantRequest,
): Promise<ProductVariant> {
  const res = await api.post<ApiResponse<ProductVariant>>(
    `/admin/products/${encodeURIComponent(productId)}/variants`,
    payload,
  );
  return res.data.data;
}

export async function updateAdminVariant(
  variantId: string,
  payload: AdminVariantRequest,
): Promise<ProductVariant> {
  const res = await api.put<ApiResponse<ProductVariant>>(
    `/admin/variants/${encodeURIComponent(variantId)}`,
    payload,
  );
  return res.data.data;
}

export async function getAdminOrders(
  params: AdminOrderQueryParams = {},
): Promise<PageResponse<Order>> {
  const cleanParams: Record<string, string | number> = {
    page: params.page ?? 0,
    size: params.size ?? 20,
  };
  if (params.status) {
    cleanParams.status = params.status;
  }

  const res = await api.get<ApiResponse<PageResponse<Order>>>('/admin/orders', {
    params: cleanParams,
  });
  return res.data.data;
}

export async function updateAdminOrderStatus(
  orderCode: string,
  payload: UpdateOrderStatusRequest,
): Promise<Order> {
  const res = await api.patch<ApiResponse<Order>>(
    `/admin/orders/${encodeURIComponent(orderCode)}/status`,
    payload,
  );
  return res.data.data;
}

export async function createAdminCategory(
  payload: AdminCategoryRequest,
): Promise<CategoryItem> {
  const res = await api.post<ApiResponse<CategoryItem>>(
    '/admin/categories',
    payload,
  );
  return res.data.data;
}

export async function createAdminBrand(
  payload: AdminBrandRequest,
): Promise<BrandItem> {
  const res = await api.post<ApiResponse<BrandItem>>('/admin/brands', payload);
  return res.data.data;
}
