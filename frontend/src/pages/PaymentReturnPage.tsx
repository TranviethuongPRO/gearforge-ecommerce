import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  simulateVnPayPayment,
  verifyVnPayReturn,
  type PaymentCallbackResponse,
} from '../features/orders/api';
import { getApiErrorMessage } from '../features/auth/api';
import { formatVND } from '../lib/format';

export function PaymentReturnPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const isMock = searchParams.get('mock') === 'true';
  const mockOrderCode = searchParams.get('orderCode') ?? '';
  const mockTxnRef = searchParams.get('txnRef') ?? mockOrderCode;
  const mockAmount = Number(searchParams.get('amount') ?? '0');

  const [simulatedResult, setSimulatedResult] =
    useState<PaymentCallbackResponse | null>(null);

  const realCallbackParams = useMemo(() => {
    const entries: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      entries[key] = value;
    });
    return entries;
  }, [searchParams]);

  const hasVnPayParams = !isMock && Boolean(searchParams.get('vnp_TxnRef'));

  const {
    data: verifiedResult,
    isLoading: isVerifying,
    isError: verifyError,
    error: verifyErrObj,
  } = useQuery({
    queryKey: ['vnpay-return', searchParams.toString()],
    queryFn: () => verifyVnPayReturn(realCallbackParams),
    enabled: hasVnPayParams,
    retry: false,
  });

  const simulateMutation = useMutation({
    mutationFn: ({ orderCode, success }: { orderCode: string; success: boolean }) =>
      simulateVnPayPayment(orderCode, success),
    onSuccess: (res) => {
      setSimulatedResult(res);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', res.orderCode] });
      if (res.paymentRecordStatus === 'SUCCESS') {
        toast.success('Giả lập thanh toán thành công!');
      } else {
        toast.error('Đã giả lập thanh toán thất bại / hủy giao dịch');
      }
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể giả lập giao dịch VNPay'));
    },
  });

  const finalResult = isMock ? simulatedResult : verifiedResult;

  // Mock VNPay Sandbox interactive screen before user chooses outcome
  if (isMock && !finalResult) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-cyan-500/30 bg-slate-900/80 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <CreditCard className="h-6 w-6" />
            </span>
            <div>
              <span className="inline-block rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                VNPay Sandbox (Local Mock)
              </span>
              <h1 className="mt-1 text-xl font-extrabold text-white">
                Cổng thanh toán giả lập
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Môi trường local chưa cấu hình <code className="text-cyan-300">VNPAY_TMN_CODE</code> và{' '}
            <code className="text-cyan-300">VNPAY_HASH_SECRET</code>. Chọn kết quả giao dịch bên dưới để kiểm thử toàn bộ luồng thanh toán đơn hàng.
          </p>

          <dl className="mt-6 space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-400">Mã đơn hàng</dt>
              <dd className="font-mono font-bold text-white">{mockOrderCode || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Mã giao dịch</dt>
              <dd className="font-mono text-slate-200">{mockTxnRef || '—'}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-800 pt-2.5">
              <dt className="text-slate-400">Số tiền thanh toán</dt>
              <dd className="text-lg font-extrabold text-cyan-400">
                {formatVND(mockAmount)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={!mockOrderCode || simulateMutation.isPending}
              onClick={() =>
                simulateMutation.mutate({ orderCode: mockOrderCode, success: true })
              }
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors disabled:opacity-60"
            >
              {simulateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Thanh toán thành công
            </button>

            <button
              type="button"
              disabled={!mockOrderCode || simulateMutation.isPending}
              onClick={() =>
                simulateMutation.mutate({ orderCode: mockOrderCode, success: false })
              }
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 text-sm font-bold text-rose-300 hover:bg-rose-500/20 transition-colors disabled:opacity-60"
            >
              <XCircle className="h-4 w-4" />
              Hủy / Thất bại
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Real VNPay callback verifying state
  if (hasVnPayParams && isVerifying) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-cyan-400" />
        <h1 className="mt-4 text-xl font-bold text-white">
          Đang xác thực giao dịch VNPay...
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Vui lòng không đóng trình duyệt trong khi hệ thống kiểm tra chữ ký thanh toán.
        </p>
      </div>
    );
  }

  // Invalid / missing params or verification error
  if ((!isMock && !hasVnPayParams) || verifyError || !finalResult) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-white">
          Không thể xác thực kết quả thanh toán
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          {verifyError
            ? getApiErrorMessage(verifyErrObj, 'Chữ ký VNPay không hợp lệ hoặc giao dịch không tồn tại.')
            : 'Đường dẫn phản hồi thanh toán không chứa tham số hợp lệ.'}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/orders"
            className="rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            Xem đơn hàng của tôi
          </Link>
          <Link
            to="/"
            className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-600 transition-colors"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const isSuccess = finalResult.paymentRecordStatus === 'SUCCESS';

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 text-center sm:p-8">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            isSuccess
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-rose-500/15 text-rose-400'
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 className="h-9 w-9" />
          ) : (
            <XCircle className="h-9 w-9" />
          )}
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-white">
          {isSuccess ? 'Thanh toán thành công!' : 'Thanh toán thất bại'}
        </h1>
        <p className="mt-2 text-sm text-slate-300">{finalResult.message}</p>

        <dl className="mt-6 space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-left text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-400">Mã đơn hàng</dt>
            <dd className="font-mono font-bold text-white">{finalResult.orderCode}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-400">Mã giao dịch</dt>
            <dd className="font-mono text-slate-200">{finalResult.transactionRef}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-400">Số tiền</dt>
            <dd className="font-bold text-cyan-400">{formatVND(finalResult.amount)}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to={`/orders/${finalResult.orderCode}`}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-cyan-500 px-6 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            Xem chi tiết đơn hàng
          </Link>
          <Link
            to="/products"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-6 text-sm font-semibold text-slate-200 hover:border-slate-600 transition-colors"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    </div>
  );
}
