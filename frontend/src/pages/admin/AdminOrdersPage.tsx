import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import {
  getAdminOrders,
  getApiErrorMessage,
  updateAdminOrderStatus,
} from '../../features/admin/api';
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  type OrderStatus,
} from '../../features/orders/api';
import { formatVND } from '../../lib/format';

type StatusFilter = 'ALL' | OrderStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ xác nhận' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'SHIPPING', label: 'Đang giao' },
  { value: 'DELIVERED', label: 'Đã giao' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'SHIPPING',
  'DELIVERED',
  'CANCELLED',
];

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(0);
  const [updatingCode, setUpdatingCode] = useState<string | null>(null);

  const { data: ordersPage, isLoading } = useQuery({
    queryKey: ['admin', 'orders', statusFilter, page],
    queryFn: () =>
      getAdminOrders({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        page,
        size: 15,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      orderCode,
      status,
    }: {
      orderCode: string;
      status: OrderStatus;
    }) => updateAdminOrderStatus(orderCode, { status }),
    onMutate: ({ orderCode }) => {
      setUpdatingCode(orderCode);
    },
    onSuccess: (updated) => {
      toast.success(
        `Đã chuyển đơn ${updated.orderCode} sang "${ORDER_STATUS_META[updated.status].label}"`,
      );
      void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
    onError: (err) => {
      toast.error(
        getApiErrorMessage(err, 'Không thể cập nhật trạng thái đơn hàng'),
      );
    },
    onSettled: () => {
      setUpdatingCode(null);
    },
  });

  const orders = ordersPage?.content ?? [];
  const totalPages = ordersPage?.totalPages ?? 0;

  const handleFilterChange = (next: StatusFilter) => {
    setStatusFilter(next);
    setPage(0);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800/80 pb-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Quản lý đơn hàng
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Lọc theo trạng thái và cập nhật tiến độ xử lý đơn hàng trực tiếp.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => handleFilterChange(tab.value)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-cyan-500 text-slate-950'
                  : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-400">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-bold text-white">
            Không có đơn hàng nào
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Không tìm thấy đơn hàng khớp với bộ lọc hiện tại.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-950/40 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Mã đơn / Ngày</th>
                  <th className="px-5 py-3.5 font-semibold">Khách hàng</th>
                  <th className="px-5 py-3.5 font-semibold">Sản phẩm</th>
                  <th className="px-5 py-3.5 font-semibold">Thanh toán</th>
                  <th className="px-5 py-3.5 text-right font-semibold">
                    Tổng tiền
                  </th>
                  <th className="px-5 py-3.5 font-semibold">Trạng thái</th>
                  <th className="px-5 py-3.5 font-semibold">Cập nhật</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {orders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status];
                  const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus];
                  const isFinal =
                    order.status === 'DELIVERED' ||
                    order.status === 'CANCELLED';
                  const isUpdating = updatingCode === order.orderCode;
                  const totalQty = order.items.reduce(
                    (sum, item) => sum + item.quantity,
                    0,
                  );

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <p className="font-mono text-xs font-bold text-white">
                          {order.orderCode}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-200">
                          {order.shippingAddress?.recipientName ?? '—'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.shippingAddress?.phone ?? ''}
                        </p>
                      </td>

                      <td className="max-w-56 px-5 py-3.5">
                        <p className="truncate text-slate-200">
                          {order.items[0]?.productName ?? '—'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {totalQty} sản phẩm
                          {order.items.length > 1
                            ? ` (+${order.items.length - 1} dòng)`
                            : ''}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${paymentMeta.className}`}
                        >
                          {order.paymentMethod} · {paymentMeta.label}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold text-cyan-400">
                        {formatVND(order.totalAmount)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        <select
                          aria-label={`Cập nhật trạng thái đơn ${order.orderCode}`}
                          value={order.status}
                          disabled={isFinal || isUpdating}
                          onChange={(e) => {
                            const nextStatus = e.target.value as OrderStatus;
                            if (nextStatus === order.status) return;
                            statusMutation.mutate({
                              orderCode: order.orderCode,
                              status: nextStatus,
                            });
                          }}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-cyan-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {ORDER_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-800/80 px-5 py-3.5">
              <p className="text-xs text-slate-400">
                Tổng cộng {ordersPage?.totalElements ?? 0} đơn hàng
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-700 disabled:opacity-40"
                >
                  Trang trước
                </button>
                <span className="text-xs text-slate-400">
                  Trang {page + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={ordersPage?.last}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-700 disabled:opacity-40"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
