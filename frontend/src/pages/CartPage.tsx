import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  clearCart,
  FREE_SHIPPING_THRESHOLD,
  getCart,
  removeCartItem,
  STANDARD_SHIPPING_FEE,
  updateCartItem,
  type CartResponse,
} from '../features/cart/api';
import { getApiErrorMessage } from '../features/auth/api';
import { formatVND } from '../lib/format';
import { useAuthStore } from '../stores/useAuthStore';
import { useCartStore } from '../stores/useCartStore';

export function CartPage() {
  const user = useAuthStore((s) => s.user);
  const setItemCount = useCartStore((s) => s.setItemCount);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: getCart,
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (cart) {
      setItemCount(cart.totalItems);
    }
  }, [cart, setItemCount]);

  const updateMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      updateCartItem(itemId, quantity),
    onSuccess: (updated: CartResponse) => {
      queryClient.setQueryData(['cart'], updated);
      setItemCount(updated.totalItems);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể cập nhật số lượng'));
    },
  });

  const removeMutation = useMutation({
    mutationFn: (itemId: string) => removeCartItem(itemId),
    onSuccess: (updated: CartResponse) => {
      queryClient.setQueryData(['cart'], updated);
      setItemCount(updated.totalItems);
      toast.success('Đã xóa sản phẩm khỏi giỏ hàng');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể xóa sản phẩm'));
    },
  });

  const clearMutation = useMutation({
    mutationFn: clearCart,
    onSuccess: () => {
      const empty: CartResponse = { items: [], totalItems: 0, subtotal: 0 };
      queryClient.setQueryData(['cart'], empty);
      setItemCount(0);
      toast.success('Đã làm trống giỏ hàng');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể xóa giỏ hàng'));
    },
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-cyan-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white">
          Đăng nhập để xem giỏ hàng của bạn
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Giỏ hàng của bạn được đồng bộ an toàn theo tài khoản GearForge.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/login', { state: { from: location } })}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            Đăng nhập ngay
            <ArrowRight className="h-4 w-4" />
          </button>
          <Link
            to="/products"
            className="inline-flex items-center rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-600 transition-colors"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="h-28 animate-pulse rounded-2xl bg-slate-900" />
            <div className="h-28 animate-pulse rounded-2xl bg-slate-900" />
          </div>
          <div className="h-64 animate-pulse rounded-2xl bg-slate-900 lg:col-span-4" />
        </div>
      </div>
    );
  }

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;
  const totalItems = cart?.totalItems ?? 0;
  const qualifiesFreeShip = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = items.length === 0 ? 0 : qualifiesFreeShip ? 0 : STANDARD_SHIPPING_FEE;
  const estimatedTotal = subtotal + shippingFee;
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShipProgress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-slate-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white">Giỏ hàng đang trống</h1>
        <p className="mt-2 text-sm text-slate-400">
          Hãy khám phá các mẫu bàn phím cơ, chuột gaming và màn hình hiệu năng cao tại GearForge.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
        >
          Khám phá sản phẩm
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const isBusy =
    updateMutation.isPending || removeMutation.isPending || clearMutation.isPending;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Giỏ hàng của bạn
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {totalItems} sản phẩm trong giỏ hàng
          </p>
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => clearMutation.mutate()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Xóa tất cả
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="space-y-4 lg:col-span-8">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center"
            >
              <Link
                to={`/products/${item.productSlug}`}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-slate-600">
                    No Image
                  </div>
                )}
              </Link>

              <div className="min-w-0 flex-1 space-y-1">
                <Link
                  to={`/products/${item.productSlug}`}
                  className="block truncate text-base font-bold text-white hover:text-cyan-400 transition-colors"
                >
                  {item.productName}
                </Link>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">
                    {item.variantName}
                  </span>
                  <span>SKU: {item.sku}</span>
                  <span>·</span>
                  <span>Còn {item.stockQuantity} sẵn kho</span>
                </div>
                <div className="pt-1 text-sm font-semibold text-cyan-400">
                  {formatVND(item.unitPrice)}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <div className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-950">
                  <button
                    type="button"
                    aria-label="Giảm số lượng"
                    disabled={isBusy}
                    onClick={() =>
                      updateMutation.mutate({
                        itemId: item.id,
                        quantity: item.quantity - 1,
                      })
                    }
                    className="flex h-9 w-9 items-center justify-center text-slate-300 hover:text-white disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold text-white">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Tăng số lượng"
                    disabled={isBusy || item.quantity >= item.stockQuantity}
                    onClick={() =>
                      updateMutation.mutate({
                        itemId: item.id,
                        quantity: item.quantity + 1,
                      })
                    }
                    className="flex h-9 w-9 items-center justify-center text-slate-300 hover:text-white disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-white">
                    {formatVND(item.lineTotal)}
                  </span>
                  <button
                    type="button"
                    aria-label="Xóa sản phẩm"
                    disabled={isBusy}
                    onClick={() => removeMutation.mutate(item.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition-colors disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h2 className="text-lg font-bold text-white">Tóm tắt đơn hàng</h2>

            {/* Free shipping progress */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium">
                <Truck className="h-4 w-4 shrink-0 text-cyan-400" />
                {qualifiesFreeShip ? (
                  <span className="text-emerald-400">
                    Đơn hàng của bạn được <strong>Miễn phí vận chuyển</strong>!
                  </span>
                ) : (
                  <span className="text-slate-300">
                    Mua thêm{' '}
                    <strong className="text-cyan-400">
                      {formatVND(remainingForFreeShip)}
                    </strong>{' '}
                    để được miễn phí vận chuyển
                  </span>
                )}
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    qualifiesFreeShip ? 'bg-emerald-400' : 'bg-cyan-500'
                  }`}
                  style={{ width: `${freeShipProgress}%` }}
                />
              </div>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between text-slate-300">
                <dt>Tạm tính ({totalItems} sản phẩm)</dt>
                <dd className="font-semibold text-white">{formatVND(subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <dt>Phí vận chuyển</dt>
                <dd className="font-semibold text-white">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-400">Miễn phí</span>
                  ) : (
                    formatVND(shippingFee)
                  )}
                </dd>
              </div>
              <div className="border-t border-slate-800 pt-3 flex items-center justify-between">
                <dt className="text-base font-bold text-white">Tổng cộng</dt>
                <dd className="text-xl font-extrabold text-cyan-400">
                  {formatVND(estimatedTotal)}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
            >
              Tiến hành thanh toán
              <ArrowRight className="h-4 w-4" />
            </button>

            <Link
              to="/products"
              className="block text-center text-xs font-medium text-slate-400 hover:text-cyan-400 transition-colors"
            >
              ← Tiếp tục mua sắm
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
