import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Check, RotateCcw, XCircle } from 'lucide-react';
import type { ReturnDetailResponse, ReturnStatus } from '../../shared/api/dto/returns.dto';
import { getCurrentAccessToken, getSavedUserProfile } from '../../shared/auth/authSession';
import { AccountSidebar } from '../../shared/layouts/AccountSidebar';
import { panelClass } from '../../shared/components/AdminDataUI';
import { dateText } from '../../shared/components/adminDataUtils';
import { conditionLabel, returnMoney, returnStatuses } from './returnHelpers';

export function ReturnBadge({ status }: { status: ReturnStatus }) {
  const info = returnStatuses[status];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${info?.style ?? 'bg-slate-100 text-slate-700'}`}><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />{info?.label ?? status}</span>;
}

export function CustomerReturnsLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  if (!getCurrentAccessToken() || !getSavedUserProfile()?.id) return <Navigate replace to={`/login?returnUrl=${encodeURIComponent(location.pathname + location.search)}`} />;
  return <main className="min-h-screen bg-[#f5f7fb] px-4 py-8 text-slate-900 sm:px-6"><div className="mx-auto grid max-w-[1400px] items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]"><AccountSidebar /><div className="min-w-0 space-y-6">{children}</div></div></main>;
}

function ReturnTimeline({ detail }: { detail: ReturnDetailResponse }) {
  const stages: { status: ReturnStatus; date?: string | null }[] = detail.status === 'Rejected'
    ? [{ status: 'Requested', date: detail.requestedAt }, { status: 'Rejected' }]
    : [{ status: 'Requested', date: detail.requestedAt }, { status: 'Approved', date: detail.approvedAt }, { status: 'Returning' }, { status: 'Received', date: detail.receivedAt }, { status: 'Completed', date: detail.completedAt }];
  const current = stages.findIndex((stage) => stage.status === detail.status);
  return <section className={`${panelClass} p-5 sm:p-6`}><h2 className="font-bold">Tiến trình trả hàng</h2><ol className="mt-6 grid gap-5 sm:grid-cols-5">{stages.map((stage, index) => {
    // Returning may be skipped when the store receives directly from Approved.
    const skipped = stage.status === 'Returning' && current > index;
    const reached = Boolean(stage.date) || stage.status === detail.status;
    return <li key={stage.status} aria-current={stage.status === detail.status ? 'step' : undefined} className="flex gap-3 sm:block"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${stage.status === 'Rejected' ? 'border-red-200 bg-red-50 text-red-700' : reached ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>{stage.status === 'Rejected' ? <XCircle className="h-4 w-4" aria-hidden="true" /> : reached ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}</span><div className="sm:mt-3"><p className={`text-sm font-semibold ${reached ? 'text-slate-900' : 'text-slate-500'}`}>{returnStatuses[stage.status].label}</p><p className="mt-1 text-xs leading-5 text-slate-500">{stage.date ? dateText(stage.date) : skipped ? 'Không có mốc thời gian' : stage.status === detail.status ? 'Trạng thái hiện tại' : 'Chưa đến bước này'}</p></div></li>;
  })}</ol></section>;
}

export function ReturnDetails({ detail, admin = false, children }: { detail: ReturnDetailResponse; admin?: boolean; children?: ReactNode }) {
  return <>
    <header className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Trả hàng / Chi tiết yêu cầu</p><h1 className="mt-2 break-words text-2xl font-extrabold">Đơn hàng #{detail.orderCode}</h1><p className="mt-2 text-sm text-slate-600">Gửi lúc {dateText(detail.requestedAt)} · {detail.itemCount} dòng sản phẩm</p></div><ReturnBadge status={detail.status} /></header>
    <p className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-900">{returnStatuses[detail.status]?.description}</p>
    {detail.status === 'Rejected' && <section role="note" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800"><h2 className="font-bold">Lý do từ chối</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{detail.rejectionReason || 'Cửa hàng chưa cung cấp lý do. Vui lòng liên hệ để được hỗ trợ.'}</p></section>}
    <ReturnTimeline detail={detail} />
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]"><div className="min-w-0 space-y-6">
      <section className={`${panelClass} p-5 sm:p-6`}><h2 className="font-bold">Lý do trả hàng</h2><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{detail.reason}</p></section>
      <section className={`${panelClass} overflow-hidden`}><div className="border-b border-slate-100 p-5"><h2 className="font-bold">Sản phẩm yêu cầu trả</h2><p className="mt-1 text-sm text-slate-600">Tình trạng và số lượng nhập kho được cập nhật khi cửa hàng nhận hàng.</p></div><div className="divide-y divide-slate-100">{detail.items.map((item) => <article key={item.id} className="p-5"><div className="flex flex-wrap justify-between gap-3"><div className="min-w-0"><h3 className="break-words font-semibold">{item.productName}</h3><p className="mt-1 break-words text-sm text-slate-600">{item.variantName}</p><p className="mt-1 break-all font-mono text-xs text-slate-500">SKU: {item.sku}</p></div><p className="text-sm font-semibold">{returnMoney(item.unitPrice)} <span className="font-normal text-slate-500">× {item.quantity}</span></p></div><dl className="mt-4 grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3"><div><dt className="text-slate-500">Số lượng trả</dt><dd className="mt-1 font-semibold">{item.quantity}</dd></div><div><dt className="text-slate-500">Tình trạng</dt><dd className="mt-1 break-words font-semibold">{conditionLabel(item.condition)}</dd></div><div><dt className="text-slate-500">Đã nhập lại kho</dt><dd className="mt-1 font-semibold">{detail.receivedAt || ['Received', 'Completed'].includes(detail.status) ? item.restockQuantity : 'Chưa kiểm kho'}</dd></div></dl>{item.note && <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600"><span className="font-semibold">Ghi chú: </span>{item.note}</p>}</article>)}</div></section>
    </div><aside className="space-y-5">    <section className={`${panelClass} p-5`}><h2 className="font-bold">Thông tin phiếu trả</h2><dl className="mt-4 space-y-4 text-sm"><div><dt className="text-slate-500">Mã phiếu</dt><dd className="mt-1 break-all font-mono text-xs">{detail.id}</dd></div><div><dt className="text-slate-500">Đơn hàng</dt><dd className="mt-1 font-semibold">{admin ? <Link className="text-blue-700 hover:underline" to={`/admin/orders/${encodeURIComponent(detail.orderId)}`}>{detail.orderCode}</Link> : <Link className="text-blue-700 hover:underline" to={`/orders/${detail.orderId}`}>{detail.orderCode}</Link>}</dd></div><div><dt className="text-slate-500">Khách hàng</dt><dd className="mt-1 break-words font-semibold">{detail.customerName}</dd><dd className="mt-1 break-all text-slate-600">{detail.customerEmail}</dd></div></dl></section>{children}</aside></div>
  </>;
}
