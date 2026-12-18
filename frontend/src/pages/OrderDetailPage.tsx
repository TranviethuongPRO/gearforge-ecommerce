import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  cancelOrder,
  getOrderByCode,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../features/orders/api';
import { getApiErrorMessage } from '../features/auth/api';
import { formatVND } from '../lib/format';

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export function OrderDetailPage() {
  const { orderCode = '' } = useParams();
  const queryClient = useQueryClient();

  const {
    data: order,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['order', orderCode],
    queryFn: () => getOrderByCode(orderCode),
    enabled: Boolean(orderCode),
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(orderCode),
    onSuccess: (updated) => {
      queryClient.setQueryData(['order', orderCode], updated);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Đã hủy đơn hàng và hoàn lại tồn kho');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể hủy đơn hàng'));
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-800" />
        <div className="h-48 animate-pulse rounded-2xl bg-slate-900" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-900" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-white">Không tìm thấy đơn hàng</h1>
        <p className="mt-2 text-sm text-slate-400">
          Mã đơn hàng không tồn tại hoặc không thuộc tài khoản của bạn.
        </p>
        <Link
          to="/orders"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách đơn hàng
        </Link>
      </div>
    );
  }

  const statusMeta = ORDER_STATUS_META[order.status];
  const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus];
  const canCancel = order.status === 'PENDING';

  const handleCancel = () => {
    if (!window.confirm(`Bạn có chắc chắn muốn hủy đơn hàng ${order.orderCode}?`)) {
      return;
    }
    cancelMutation.mutate();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-cyan-400 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại đơn hàng của tôi
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono text-2xl font-extrabold text-white">
                {order.orderCode}
              </h1>
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${statusMeta.className}`}
              >
                {statusMeta.label}
              </span>
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${paymentMeta.className}`}
              >
                {paymentMeta.label}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Đặt lúc {formatDateTime(order.createdAt)}
            </p>
          </div>

          {canCancel && (
            <button
              type="button"
              disabled={cancelMutation.isPending}
              onClick={handleCancel}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition-colors disabled:opacity-50"
            >
              {cancelMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              Hủy đơn hàng
            </button>
          )}
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <MapPin className="h-4 w-4 text-cyan-400" />
            Địa chỉ nhận hàng
          </div>
          <div className="mt-3 space-y-1 text-sm text-slate-300">
            <p className="font-semibold text-white">
              {order.shippingAddress?.recipientName}
            </p>
            <p className="text-slate-400">{order.shippingAddress?.phone}</p>
            <p className="text-slate-300">
              {order.shippingAddress?.streetAddress}, {order.shippingAddress?.ward},{' '}
              {order.shippingAddress?.district}, {order.shippingAddress?.province}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <CreditCard className="h-4 w-4 text-cyan-400" />
            Thông tin thanh toán
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-400">Phương thức</dt>
              <dd className="font-semibold text-white">
                {order.paymentMethod === 'COD'
                  ? 'Thanh toán khi nhận hàng (COD)'
                  : 'Cổng thanh toán VNPay'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Trạng thái thanh toán</dt>
              <dd className="font-semibold text-white">{paymentMeta.label}</dd>
            </div>
            {order.note && (
              <div className="border-t border-slate-800 pt-2">
                <dt className="text-xs text-slate-400">Ghi chú đơn hàng</dt>
                <dd className="mt-0.5 text-xs text-slate-200">{order.note}</dd>
              </div>
            )}
          </dl>
        </section>
      </div>

      {/* Items table */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
        <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
          <Package className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-bold text-white">
            Danh sách sản phẩm ({order.items.length})
          </h2>
        </div>

        <div className="divide-y divide-slate-800/80">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-white">{item.productName}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {item.variantName} · SKU: {item.sku}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="text-slate-400">
                  {formatVND(item.unitPrice)} × {item.quantity}
                </p>
                <p className="font-bold text-white">{formatVND(item.lineTotal)}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-800 bg-slate-950/60 px-5 py-4">
          <dl className="ml-auto max-w-xs space-y-2 text-sm">
            <div className="flex justify-between text-slate-300">
              <dt>Tạm tính</dt>
              <dd className="font-semibold text-white">{formatVND(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-slate-300">
              <dt>Phí vận chuyển</dt>
              <dd className="font-semibold text-white">
                {order.shippingFee === 0 ? (
                  <span className="text-emerald-400">Miễn phí</span>
                ) : (
                  formatVND(order.shippingFee)
                )}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-800 pt-2">
              <dt className="text-base font-bold text-white">Tổng thanh toán</dt>
              <dd className="text-lg font-extrabold text-cyan-400">
                {formatVND(order.totalAmount)}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
