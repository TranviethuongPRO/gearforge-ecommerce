import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Box,
  Clock,
  DollarSign,
  ShoppingBag,
} from 'lucide-react';
import { getAdminOrders, getAdminStats } from '../../features/admin/api';
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../../features/orders/api';
import { formatVND } from '../../lib/format';

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export function AdminDashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: getAdminStats,
  });

  const { data: recentOrdersPage, isLoading: ordersLoading } = useQuery({
    queryKey: ['admin', 'orders', 'recent'],
    queryFn: () => getAdminOrders({ page: 0, size: 8 }),
  });

  const recentOrders = recentOrdersPage?.content ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Tổng quan hệ thống
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Theo dõi doanh thu, đơn hàng đang chờ xử lý và tình trạng tồn kho.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/products"
            className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-cyan-500/40 hover:text-white transition-colors"
          >
            Quản lý sản phẩm
          </Link>
          <Link
            to="/admin/orders"
            className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            Xử lý đơn hàng
          </Link>
        </div>
      </div>

      {statsLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tổng doanh thu
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <DollarSign className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-xl font-extrabold text-white">
              {formatVND(stats?.totalRevenue ?? 0)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Đơn đã thanh toán / đã giao
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tổng đơn hàng
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                <ShoppingBag className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-white">
              {stats?.totalOrders ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">Tất cả trạng thái</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Chờ xác nhận
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-amber-300">
              {stats?.pendingOrders ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">Cần admin duyệt sớm</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Sản phẩm
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                <Box className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-white">
              {stats?.totalProducts ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">Trong toàn bộ danh mục</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Sắp hết hàng
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <p
              className={`mt-3 text-2xl font-extrabold ${
                (stats?.lowStockVariantsCount ?? 0) > 0
                  ? 'text-rose-300'
                  : 'text-white'
              }`}
            >
              {stats?.lowStockVariantsCount ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Biến thể tồn kho &le; 5
            </p>
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-white">Đơn hàng gần nhất</h2>
            <p className="text-xs text-slate-400">
              8 đơn hàng mới nhất được tạo trên hệ thống
            </p>
          </div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
          >
            Xem tất cả
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {ordersLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-12 animate-pulse rounded-xl bg-slate-800/70"
              />
            ))}
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Chưa có đơn hàng nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-950/40 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Mã đơn</th>
                  <th className="px-5 py-3 font-semibold">Khách hàng</th>
                  <th className="px-5 py-3 font-semibold">Thời gian</th>
                  <th className="px-5 py-3 font-semibold">Thanh toán</th>
                  <th className="px-5 py-3 font-semibold">Trạng thái</th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Tổng tiền
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {recentOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status];
                  const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus];
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-white">
                        {order.orderCode}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-200">
                          {order.shippingAddress?.recipientName ?? '—'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.shippingAddress?.phone ?? ''}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-400">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${paymentMeta.className}`}
                        >
                          {order.paymentMethod} · {paymentMeta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold text-cyan-400">
                        {formatVND(order.totalAmount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
