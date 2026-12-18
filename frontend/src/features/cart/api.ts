import { api, type ApiResponse } from '../../lib/api';

export const FREE_SHIPPING_THRESHOLD = 2_000_000;
export const STANDARD_SHIPPING_FEE = 30_000;

export interface CartItem {
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantName: string;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  stockQuantity: number;
  lineTotal: number;
}

export interface CartResponse {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
}

export interface AddToCartPayload {
  variantId: string;
  quantity: number;
}

export async function getCart(): Promise<CartResponse> {
  const res = await api.get<ApiResponse<CartResponse>>('/cart');
  return res.data.data;
}

export async function addToCart(payload: AddToCartPayload): Promise<CartResponse> {
  const res = await api.post<ApiResponse<CartResponse>>('/cart/items', payload);
  return res.data.data;
}

export async function updateCartItem(
  itemId: string,
  quantity: number,
): Promise<CartResponse> {
  const res = await api.patch<ApiResponse<CartResponse>>(`/cart/items/${itemId}`, {
    quantity,
  });
  return res.data.data;
}

export async function removeCartItem(itemId: string): Promise<CartResponse> {
  const res = await api.delete<ApiResponse<CartResponse>>(`/cart/items/${itemId}`);
  return res.data.data;
}

export async function clearCart(): Promise<void> {
  await api.delete<ApiResponse<null>>('/cart');
}
