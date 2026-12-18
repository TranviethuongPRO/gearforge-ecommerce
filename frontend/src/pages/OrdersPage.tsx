import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Package, ShoppingBag } from 'lucide-react';
import {
  getOrders,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../features/orders/api';
import { formatVND } from '../lib/format';

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export function OrdersPage() {
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['orders', page],
    queryFn: () => getOrders(page, 10),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-52 animate-pulse rounded bg-slate-800" />
        <div className="h-28 animate-pulse rounded-2xl bg-slate-900" />
        <div className="h-28 animate-pulse rounded-2xl bg-slate-900" />
      </div>
    );
  }

  const orders = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-800/80 pb-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Đơn hàng của tôi
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Theo dõi trạng thái xử lý, giao hàng và lịch sử thanh toán.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-white">
            Bạn chưa có đơn hàng nào
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Hãy đặt mua sản phẩm gaming gear đầu tiên của bạn ngay hôm nay.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            Khám phá sản phẩm
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status];
            const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus];
            const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0);

            return (
              <Link
                key={order.id}
                to={`/orders/${order.orderCode}`}
                className="block rounded-2xl border border-slate-800 bg-slate-900/60 p-5 hover:border-cyan-500/40 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Package className="h-4 w-4 text-cyan-400" />
                    <span className="font-mono text-sm font-bold text-white">
                      {order.orderCode}
                    </span>
                    <span className="text-xs text-slate-500">
                      · {formatDateTime(order.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${paymentMeta.className}`}
                    >
                      {order.paymentMethod} · {paymentMeta.label}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 text-sm">
                    <p className="font-medium text-slate-200">
                      {order.items[0]?.productName ?? 'Đơn hàng GearForge'}
                      {order.items.length > 1
                        ? ` và ${order.items.length - 1} sản phẩm khác`
                        : ''}
                    </p>
                    <p className="text-xs text-slate-400">
                      Tổng cộng {totalQty} sản phẩm · Người nhận:{' '}
                      {order.shippingAddress?.recipientName ?? '—'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="block text-xs text-slate-400">Tổng tiền</span>
                      <span className="text-base font-extrabold text-cyan-400">
                        {formatVND(order.totalAmount)}
                      </span>
                    </div>
                    <ChevronRight className="h-5 w-5 text-slate-500" />
                  </div>
                </div>
              </Link>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-700 disabled:opacity-40"
              >
                Trang trước
              </button>
              <span className="text-xs text-slate-400">
                Trang {page + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={data?.last}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-700 disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
