import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Banknote,
  CreditCard,
  Loader2,
  MapPin,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  FREE_SHIPPING_THRESHOLD,
  getCart,
  STANDARD_SHIPPING_FEE,
} from '../features/cart/api';
import { getAddresses, getApiErrorMessage } from '../features/auth/api';
import {
  createOrder,
  type CreateOrderPayload,
  type PaymentMethod,
  type ShippingAddress,
} from '../features/orders/api';
import { formatVND } from '../lib/format';
import { useCartStore } from '../stores/useCartStore';
import { useAuthStore } from '../stores/useAuthStore';

export function CheckoutPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setItemCount = useCartStore((s) => s.setItemCount);

  const { data: cart, isLoading: cartLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: getCart,
  });

  const { data: addresses = [], isLoading: addressesLoading } = useQuery({
    queryKey: ['addresses'],
    queryFn: getAddresses,
  });

  const defaultAddressId =
    addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? '';

  const [selectedAddressMode, setSelectedAddressMode] = useState<'saved' | 'new'>('saved');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [note, setNote] = useState('');
  const [newAddress, setNewAddress] = useState<ShippingAddress>({
    recipientName: user?.fullName ?? '',
    phone: user?.phone ?? '',
    province: '',
    district: '',
    ward: '',
    streetAddress: '',
  });

  const effectiveMode: 'saved' | 'new' =
    addresses.length === 0 ? 'new' : selectedAddressMode;
  const effectiveAddressId = selectedAddressId || defaultAddressId;

  const orderMutation = useMutation({
    mutationFn: (payload: CreateOrderPayload) => createOrder(payload),
    onSuccess: (order) => {
      setItemCount(0);
      queryClient.setQueryData(['cart'], { items: [], totalItems: 0, subtotal: 0 });
      queryClient.invalidateQueries({ queryKey: ['orders'] });

      if (order.paymentUrl) {
        toast.success('Đang chuyển hướng tới cổng thanh toán VNPay...');
        window.location.href = order.paymentUrl;
      } else {
        toast.success(`Đặt hàng thành công! Mã đơn: ${order.orderCode}`);
        navigate(`/orders/${order.orderCode}`);
      }
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể tạo đơn hàng, vui lòng thử lại'));
    },
  });

  if (cartLoading || addressesLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-56 animate-pulse rounded bg-slate-800" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-900 lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-2xl bg-slate-900 lg:col-span-5" />
        </div>
      </div>
    );
  }

  const items = cart?.items ?? [];
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-slate-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white">Giỏ hàng đang trống</h1>
        <p className="mt-2 text-sm text-slate-400">
          Bạn cần có ít nhất một sản phẩm trong giỏ hàng trước khi thanh toán.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center rounded-xl bg-cyan-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
        >
          Quay lại cửa hàng
        </Link>
      </div>
    );
  }

  const subtotal = cart?.subtotal ?? 0;
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const totalAmount = subtotal + shippingFee;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (effectiveMode === 'saved') {
      if (!effectiveAddressId) {
        toast.error('Vui lòng chọn địa chỉ giao hàng');
        return;
      }
      orderMutation.mutate({
        addressId: effectiveAddressId,
        paymentMethod,
        note: note.trim() || undefined,
      });
      return;
    }

    if (
      !newAddress.recipientName.trim() ||
      !newAddress.phone.trim() ||
      !newAddress.province.trim() ||
      !newAddress.district.trim() ||
      !newAddress.ward.trim() ||
      !newAddress.streetAddress.trim()
    ) {
      toast.error('Vui lòng điền đầy đủ thông tin địa chỉ giao hàng');
      return;
    }

    orderMutation.mutate({
      shippingAddress: {
        recipientName: newAddress.recipientName.trim(),
        phone: newAddress.phone.trim(),
        province: newAddress.province.trim(),
        district: newAddress.district.trim(),
        ward: newAddress.ward.trim(),
        streetAddress: newAddress.streetAddress.trim(),
      },
      paymentMethod,
      note: note.trim() || undefined,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-800/80 pb-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Thanh toán đơn hàng
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Hoàn tất địa chỉ nhận hàng và chọn phương thức thanh toán phù hợp.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left column: Address + Payment + Note */}
        <div className="space-y-6 lg:col-span-7">
          {/* Shipping Address */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-cyan-400" />
                <h2 className="text-lg font-bold text-white">Địa chỉ nhận hàng</h2>
              </div>

              {addresses.length > 0 && (
                <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedAddressMode('saved')}
                    className={`rounded-md px-3 py-1 font-medium transition-colors ${
                      effectiveMode === 'saved'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Sổ địa chỉ ({addresses.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedAddressMode('new')}
                    className={`inline-flex items-center gap-1 rounded-md px-3 py-1 font-medium transition-colors ${
                      effectiveMode === 'new'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    Địa chỉ mới
                  </button>
                </div>
              )}
            </div>

            {effectiveMode === 'saved' && addresses.length > 0 ? (
              <div className="mt-4 space-y-3">
                {addresses.map((addr) => {
                  const isSelected = effectiveAddressId === addr.id;
                  return (
                    <label
                      key={addr.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all ${
                        isSelected
                          ? 'border-cyan-400 bg-cyan-500/10'
                          : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="savedAddress"
                        checked={isSelected}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-1 accent-cyan-400"
                      />
                      <div className="min-w-0 flex-1 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white">{addr.recipientName}</span>
                          <span className="text-slate-400">· {addr.phone}</span>
                          {addr.isDefault && (
                            <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-300">
                              Mặc định
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {addr.streetAddress}, {addr.ward}, {addr.district}, {addr.province}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Tên người nhận *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddress.recipientName}
                    onChange={(e) =>
                      setNewAddress((prev) => ({ ...prev, recipientName: e.target.value }))
                    }
                    placeholder="Nguyễn Văn A"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newAddress.phone}
                    onChange={(e) =>
                      setNewAddress((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    placeholder="0901234567"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Tỉnh / Thành phố *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddress.province}
                    onChange={(e) =>
                      setNewAddress((prev) => ({ ...prev, province: e.target.value }))
                    }
                    placeholder="TP. Hồ Chí Minh"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Quận / Huyện *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddress.district}
                    onChange={(e) =>
                      setNewAddress((prev) => ({ ...prev, district: e.target.value }))
                    }
                    placeholder="Quận 1"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Phường / Xã *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddress.ward}
                    onChange={(e) =>
                      setNewAddress((prev) => ({ ...prev, ward: e.target.value }))
                    }
                    placeholder="Phường Bến Nghé"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Số nhà, tên đường *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddress.streetAddress}
                    onChange={(e) =>
                      setNewAddress((prev) => ({ ...prev, streetAddress: e.target.value }))
                    }
                    placeholder="123 Lê Lợi"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Payment Method */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="text-lg font-bold text-white">Phương thức thanh toán</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all ${
                  paymentMethod === 'COD'
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-cyan-400"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-bold text-white text-sm">
                    <Banknote className="h-4 w-4 text-emerald-400" />
                    Thanh toán khi nhận hàng (COD)
                  </div>
                  <p className="text-xs text-slate-400">
                    Kiểm tra hàng và thanh toán tiền mặt trực tiếp cho đơn vị vận chuyển.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all ${
                  paymentMethod === 'VNPAY'
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'VNPAY'}
                  onChange={() => setPaymentMethod('VNPAY')}
                  className="mt-1 accent-cyan-400"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-bold text-white text-sm">
                    <CreditCard className="h-4 w-4 text-cyan-400" />
                    Cổng thanh toán VNPay
                  </div>
                  <p className="text-xs text-slate-400">
                    Thanh toán trực tuyến qua QR, thẻ ATM nội địa hoặc thẻ quốc tế (Sandbox).
                  </p>
                </div>
              </label>
            </div>
          </section>

          {/* Order Note */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <label htmlFor="order-note" className="block text-sm font-bold text-white">
              Ghi chú đơn hàng (tùy chọn)
            </label>
            <textarea
              id="order-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
              className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </section>
        </div>

        {/* Right column: Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h2 className="text-lg font-bold text-white">
              Đơn hàng ({cart?.totalItems ?? 0} sản phẩm)
            </h2>

            <ul className="max-h-72 divide-y divide-slate-800/80 overflow-y-auto pr-1">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {item.productName}
                    </p>
                    <p className="text-xs text-slate-400">
                      {item.variantName} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-slate-200">
                    {formatVND(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="space-y-2.5 border-t border-slate-800 pt-4 text-sm">
              <div className="flex justify-between text-slate-300">
                <dt>Tạm tính</dt>
                <dd className="font-semibold text-white">{formatVND(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-slate-300">
                <dt>Phí vận chuyển</dt>
                <dd className="font-semibold text-white">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-400">Miễn phí</span>
                  ) : (
                    formatVND(shippingFee)
                  )}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-3">
                <dt className="text-base font-bold text-white">Tổng thanh toán</dt>
                <dd className="text-xl font-extrabold text-cyan-400">
                  {formatVND(totalAmount)}
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={orderMutation.isPending}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors disabled:opacity-60"
            >
              {orderMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {orderMutation.isPending
                ? 'Đang xử lý đơn hàng...'
                : paymentMethod === 'VNPAY'
                  ? 'Đặt hàng & Thanh toán VNPay'
                  : 'Xác nhận đặt hàng'}
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              <span>Thông tin thanh toán được mã hóa an toàn</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
