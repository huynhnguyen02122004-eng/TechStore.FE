import {
  formatCurrency,
  formatDate,
  getApiError,
  orderStatusLabel,
  statusLabel,
  statusStyle,
  canConfirmCod,
  noPayments,
  methodLabel,
} from './paymentHelpers';
import { PaymentDetailsDialog } from './components/PaymentDetailsDialog';
import { ConfirmCodDialog } from './components/ConfirmCodDialog';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { AlertCircle, CalendarDays, CheckCircle2, CreditCard, Eye, Search, WalletCards } from 'lucide-react';
import {
  checkoutService,
  type PaymentDetailResponse,
  type PaymentOrderResponse,
} from '../../../shared/api/endpoints/checkoutApi';

import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';
import { useAdminPayments } from './hooks/useAdminPayments';

export function PaymentManagementPage() {
  const { request, accountId } = useAuthenticatedRequest();
  const queryClient = useQueryClient();
  const paymentsQuery = useAdminPayments();
  const payments = paymentsQuery.data ?? noPayments;
  const error = paymentsQuery.error ? getApiError(paymentsQuery.error) : null;
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [detailTarget, setDetailTarget] = useState<PaymentOrderResponse | null>(null);
  const [detailResponse, setDetailResponse] = useState<PaymentDetailResponse | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<PaymentOrderResponse | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmNote, setConfirmNote] = useState('');
  const detailRequestId = useRef(0);

  const visiblePayments = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase();
    if (!normalized) return payments;
    return payments.filter((payment) =>
      (payment.id ?? '').toLocaleLowerCase().includes(normalized) ||
      (payment.orderCode ?? payment.orderId ?? '').toLocaleLowerCase().includes(normalized) ||
      (payment.customerName ?? '').toLocaleLowerCase().includes(normalized),
    );
  }, [payments, search]);

  const openDetail = async (payment: PaymentOrderResponse) => {
    const requestId = ++detailRequestId.current;
    setDetailTarget(payment);
    setDetailResponse(null);
    setDetailError(null);
    if (!payment.id) {
      setDetailError('Giao dịch không có ID hợp lệ để tải log.');
      return;
    }
    const paymentId = payment.id;
    setIsLoadingDetail(true);
    try {
      const response = await request((token) => checkoutService.getPaymentById(token, paymentId));
      if (requestId === detailRequestId.current) setDetailResponse(response);
    } catch (detailError: unknown) {
      if (requestId === detailRequestId.current) setDetailError(getApiError(detailError));
    } finally {
      if (requestId === detailRequestId.current) setIsLoadingDetail(false);
    }
  };

  const closeDetail = () => {
    detailRequestId.current += 1;
    setDetailTarget(null);
    setDetailResponse(null);
  };

  const confirmPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!confirmTarget) return;
    setIsConfirming(true);
    setConfirmError(null);
    setNotice(null);
    try {
      if (!canConfirmCod(confirmTarget)) {
        throw new Error('Chỉ được xác nhận COD đang chờ thanh toán khi đơn hàng đã giao thành công.');
      }
      if (!confirmTarget.id) throw new Error('Không tìm thấy mã thanh toán.');
      const paymentId = confirmTarget.id;
      const confirmedPayment = await request((token) =>
        checkoutService.confirmCodPayment(token, paymentId, confirmNote),
      );
      queryClient.setQueryData<PaymentOrderResponse[]>(['admin', 'payments', accountId], (current) =>
        current?.map((payment) => payment.id === paymentId
          ? { ...payment, ...confirmedPayment }
          : payment),
      );
      setConfirmTarget(null);
      setConfirmNote('');
      setNotice(`Đã xác nhận thu tiền cho thanh toán ${confirmTarget.id}.`);
    } catch (confirmFailure: unknown) {
      setConfirmError(getApiError(confirmFailure));
    } finally {
      setIsConfirming(false);
    }
  };

  const visibleDetailPayment = detailResponse
    ? {
        ...detailResponse.payment,
        orderId: detailResponse.payment.orderId ?? detailTarget?.orderId,
        orderCode: detailResponse.payment.orderCode ?? detailTarget?.orderCode,
        customerName: detailResponse.payment.customerName ?? detailTarget?.customerName,
      }
    : detailTarget;

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-6 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Quản trị hệ thống</p>
          <h1 className="mt-1 text-2xl font-extrabold">Quản lý thanh toán</h1>
          <p className="mt-1 text-sm text-slate-500">Theo dõi giao dịch và xác nhận thu tiền COD.</p>
        </div>

        {error && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <WalletCards className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold">Danh sách thanh toán</h2>
                <p className="mt-0.5 text-xs text-slate-500">{visiblePayments.length} giao dịch</p>
              </div>
            </div>
            <label className="relative block w-full sm:max-w-sm">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Mã thanh toán, mã đơn hoặc khách hàng"
                aria-label="Tìm thanh toán"
                className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>

          {paymentsQuery.isPending || paymentsQuery.isFetching ? (
            <div className="space-y-3 p-5" aria-label="Đang tải thanh toán">
              {[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
            </div>
          ) : visiblePayments.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <WalletCards className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 font-semibold">Không tìm thấy thanh toán</h3>
              <p className="mt-1 text-sm text-slate-500">Thử thay đổi từ khóa tìm kiếm.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] border-collapse text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3">Mã thanh toán</th>
                    <th scope="col" className="px-5 py-3">Mã đơn hàng</th>
                    <th scope="col" className="px-5 py-3">Tên khách hàng</th>
                    <th scope="col" className="px-5 py-3">Số tiền</th>
                    <th scope="col" className="px-5 py-3">Phương thức</th>
                    <th scope="col" className="px-5 py-3">Trạng thái</th>
                    <th scope="col" className="px-5 py-3">Trạng thái đơn</th>
                    <th scope="col" className="px-5 py-3">Thời gian</th>
                    <th scope="col" className="px-5 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visiblePayments.map((payment, index) => {
                    return (
                      <tr key={payment.id ?? `${payment.orderId ?? 'payment'}-${index}`} className="transition hover:bg-blue-50/40">
                        <td className="px-5 py-4 text-sm font-bold text-blue-700">#{payment.id ?? '—'}</td>
                        <td className="px-5 py-4 text-sm font-semibold">#{payment.orderCode ?? payment.orderId ?? '—'}</td>
                        <td className="px-5 py-4 text-sm">{payment.customerName ?? 'Khách hàng'}</td>
                        <td className="px-5 py-4 text-sm font-bold text-red-600">{formatCurrency(payment.amount ?? payment.grandTotal)}</td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                            <CreditCard className="h-4 w-4 text-slate-400" />
                            {methodLabel(payment)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusStyle(payment.status)}`}>
                            {statusLabel(payment.status)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">{orderStatusLabel(payment.orderStatus)}</td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                            <CalendarDays className="h-4 w-4 text-slate-400" />
                            {formatDate(payment.paidAt ?? payment.createdAt)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => openDetail(payment)} disabled={!payment.id} aria-label={`Xem chi tiết thanh toán ${payment.id ?? ''}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                              <Eye className="h-4 w-4" />
                              Chi tiết
                            </button>
                            {canConfirmCod(payment) && (
                              <button type="button" onClick={() => {
                                setConfirmTarget(payment);
                                setConfirmError(null);
                                setConfirmNote('');
                              }} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-50">
                                <CheckCircle2 className="h-4 w-4" />
                                Xác nhận COD
                              </button>
                            )}
                          </div>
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

      {detailTarget && visibleDetailPayment && (
        <PaymentDetailsDialog
          visibleDetailPayment={visibleDetailPayment}
          closeDetail={closeDetail}
          detailError={detailError}
          detailResponse={detailResponse}
          isLoadingDetail={isLoadingDetail} />
      )}

      {confirmTarget && (
        <ConfirmCodDialog
          confirmTarget={confirmTarget}
          isConfirming={isConfirming}
          setConfirmTarget={setConfirmTarget}
          confirmPayment={confirmPayment}
          confirmNote={confirmNote}
          setConfirmNote={setConfirmNote}
          confirmError={confirmError} />
      )}
    </main>
  );
}
