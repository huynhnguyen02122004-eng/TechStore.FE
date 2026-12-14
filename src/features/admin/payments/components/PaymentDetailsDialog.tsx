import { X } from 'lucide-react';
import type { PaymentDetailResponse, PaymentOrderResponse } from '../../../../shared/api/endpoints/checkoutApi';

import { formatCurrency, formatDate, orderStatusLabel, statusLabel, methodLabel } from '../paymentHelpers';

interface Props {
  visibleDetailPayment: PaymentOrderResponse;
  closeDetail: () => void;
  detailError: string | null;
  detailResponse: PaymentDetailResponse | null;
  isLoadingDetail: boolean;
}

export function PaymentDetailsDialog({
  visibleDetailPayment,
  closeDetail,
  detailError,
  detailResponse,
  isLoadingDetail
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget) closeDetail();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="payment-detail-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">Chi tiết thanh toán</p>
            <h2 id="payment-detail-title" className="mt-1 break-all text-lg font-bold">#{visibleDetailPayment.id ?? '—'}</h2>
          </div>
          <button type="button" onClick={closeDetail} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-5 p-5">
          {detailError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{detailError}</p>}
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Mã đơn hàng</dt><dd className="mt-1 break-all font-bold">#{visibleDetailPayment.orderCode ?? visibleDetailPayment.orderId ?? '—'}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Khách hàng</dt><dd className="mt-1 font-bold">{visibleDetailPayment.customerName ?? 'Khách hàng'}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Số tiền</dt><dd className="mt-1 font-bold text-red-600">{formatCurrency(visibleDetailPayment.amount)}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Phương thức</dt><dd className="mt-1 font-bold">{methodLabel(visibleDetailPayment)}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Nhà cung cấp</dt><dd className="mt-1 font-bold">{visibleDetailPayment.provider ?? '—'}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Trạng thái</dt><dd className="mt-1 font-bold">{statusLabel(visibleDetailPayment.status)}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Trạng thái đơn hàng</dt><dd className="mt-1 font-bold">{orderStatusLabel(visibleDetailPayment.orderStatus)}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Mã tham chiếu</dt><dd className="mt-1 break-all font-bold">{visibleDetailPayment.paymentReference ?? '—'}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Mã giao dịch nhà cung cấp</dt><dd className="mt-1 break-all font-bold">{visibleDetailPayment.providerTransactionId ?? '—'}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Hết hạn lúc</dt><dd className="mt-1 font-bold">{formatDate(visibleDetailPayment.expiresAt ?? undefined)}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Đã thanh toán lúc</dt><dd className="mt-1 font-bold">{formatDate(visibleDetailPayment.paidAt)}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Tạo lúc</dt><dd className="mt-1 font-bold">{formatDate(visibleDetailPayment.createdAt)}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">Cập nhật lúc</dt><dd className="mt-1 font-bold">{formatDate(visibleDetailPayment.updatedAt)}</dd></div>
          </dl>
    
          <section aria-labelledby="payment-events-title">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 id="payment-events-title" className="font-bold">Lịch sử sự kiện</h3>
              {isLoadingDetail && <span role="status" className="text-xs text-slate-500">Đang tải log...</span>}
            </div>
            {detailResponse?.events.length ? (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                      <th scope="col" className="px-4 py-3">Thời gian</th>
                      <th scope="col" className="px-4 py-3">Sự kiện</th>
                      <th scope="col" className="px-4 py-3">Trạng thái provider</th>
                      <th scope="col" className="px-4 py-3">Payload</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detailResponse.events.map((item, index) => (
                      <tr key={item.id ?? `${item.createdAt ?? 'event'}-${index}`}>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{formatDate(item.createdAt)}</td>
                        <td className="px-4 py-3 font-medium">{item.eventType ?? '—'}</td>
                        <td className="px-4 py-3">{item.providerStatus ?? '—'}</td>
                        <td className="max-w-sm px-4 py-3"><pre className="whitespace-pre-wrap break-all font-sans text-xs text-slate-600">{item.payload ?? '—'}</pre></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                {isLoadingDetail ? 'Đang tải danh sách sự kiện...' : 'Chưa có sự kiện thanh toán.'}
              </p>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
