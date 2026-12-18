import { api, type ApiResponse } from '../../lib/api';
import type { PageResponse } from '../catalog/api';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethod = 'COD' | 'VNPAY';

export type PaymentStatus = 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED';

export type PaymentRecordStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export interface ShippingAddress {
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
}

export interface OrderItem {
  id: string;
  variantId: string | null;
  productName: string;
  variantName: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderCode: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  shippingAddress: ShippingAddress;
  note: string | null;
  items: OrderItem[];
  paymentUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  addressId?: string;
  shippingAddress?: ShippingAddress;
  paymentMethod: PaymentMethod;
  note?: string;
}

export interface PaymentCallbackResponse {
  orderCode: string;
  transactionRef: string;
  paymentRecordStatus: PaymentRecordStatus;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  amount: number;
  message: string;
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const res = await api.post<ApiResponse<Order>>('/orders', payload);
  return res.data.data;
}

export async function getOrders(
  page = 0,
  size = 10,
): Promise<PageResponse<Order>> {
  const res = await api.get<ApiResponse<PageResponse<Order>>>('/orders', {
    params: { page, size },
  });
  return res.data.data;
}

export async function getOrderByCode(orderCode: string): Promise<Order> {
  const res = await api.get<ApiResponse<Order>>(
    `/orders/${encodeURIComponent(orderCode)}`,
  );
  return res.data.data;
}

export async function cancelOrder(orderCode: string): Promise<Order> {
  const res = await api.post<ApiResponse<Order>>(
    `/orders/${encodeURIComponent(orderCode)}/cancel`,
  );
  return res.data.data;
}

export async function verifyVnPayReturn(
  params: Record<string, string>,
): Promise<PaymentCallbackResponse> {
  const res = await api.get<ApiResponse<PaymentCallbackResponse>>(
    '/payments/vnpay/return',
    { params },
  );
  return res.data.data;
}

export async function simulateVnPayPayment(
  orderCode: string,
  success: boolean,
): Promise<PaymentCallbackResponse> {
  const res = await api.post<ApiResponse<PaymentCallbackResponse>>(
    '/payments/vnpay/simulate',
    { orderCode, success },
  );
  return res.data.data;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: 'Chờ xác nhận',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  CONFIRMED: {
    label: 'Đã xác nhận',
    className: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  },
  SHIPPING: {
    label: 'Đang giao hàng',
    className: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
  },
  DELIVERED: {
    label: 'Đã giao hàng',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  UNPAID: {
    label: 'Chưa thanh toán',
    className: 'border-slate-700 bg-slate-800/80 text-slate-300',
  },
  PAID: {
    label: 'Đã thanh toán',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  FAILED: {
    label: 'Thanh toán lỗi',
    className: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  },
  REFUNDED: {
    label: 'Đã hoàn tiền',
    className: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
  },
};
