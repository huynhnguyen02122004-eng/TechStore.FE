import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Search } from 'lucide-react';
import { useAuthenticatedRequest } from '../../shared/auth/useAuthenticatedRequest';
import { returnsApi } from '../../shared/api/endpoints/returnsApi';
import type { ReturnsQuery, ReturnStatus } from '../../shared/api/dto/returns.dto';
import { EmptyState, ErrorState, fieldClass, LoadingState, Notice, Pagination, panelClass, secondaryClass } from '../../shared/components/AdminDataUI';
import { apiError, dateText } from '../../shared/components/adminDataUtils';
import { returnDateBoundary, returnStatuses } from './returnHelpers';
import { ReturnBadge } from './ReturnUI';

export function ReturnList({ admin = false }: { admin?: boolean }) {
  const { request, accountId, enabled } = useAuthenticatedRequest();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ReturnStatus | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [descending, setDescending] = useState(true);
  const [dismissedError, setDismissedError] = useState(0);
  const datesValid = !from || !to || from <= to;
  const params: ReturnsQuery = {
    pageNumber: page, pageSize: size, searchTerm: search || undefined, status: status || undefined,
    sortBy: 'requestedAt', isDescending: descending,
    ...(admin ? { fromDate: returnDateBoundary(from, false), toDate: returnDateBoundary(to, true) } : {}),
  };
  const list = useQuery({
    queryKey: ['returns', admin ? 'admin' : 'customer', accountId, params],
    queryFn: () => request((token) => admin ? returnsApi.list(token, params) : returnsApi.myReturns(token, params)),
    enabled: enabled && datesValid, retry: false,
  });
  const reset = () => { setInput(''); setSearch(''); setStatus(''); setFrom(''); setTo(''); setPage(1); };
  const detailPath = (id: string) => `${admin ? '/admin' : '/profile'}/returns/${id}`;

  return <>
    <header><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">{admin ? 'Bán hàng / Hậu mãi' : 'Tài khoản / Hậu mãi'}</p><h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{admin ? 'Quản lý trả hàng' : 'Yêu cầu trả hàng của tôi'}</h1><p className="mt-2 text-sm leading-6 text-slate-600">{admin ? 'Xem xét yêu cầu, theo dõi hàng trả và xác nhận số lượng nhập lại kho.' : 'Theo dõi từng bước xử lý và kết quả yêu cầu trả hàng của bạn.'}</p></header>
    {!admin && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900"><p>Để gửi yêu cầu, chọn sản phẩm từ một đơn hàng đã giao hoặc hoàn tất.</p><Link to="/profile/orders" className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">Xem đơn hàng<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link></div>}
    <section className={`${panelClass} overflow-hidden`} aria-label="Danh sách phiếu trả hàng">
      {!admin && <div className="flex gap-1 overflow-x-auto border-b border-slate-100 p-3" aria-label="Lọc theo trạng thái">{(['', ...Object.keys(returnStatuses)] as (ReturnStatus | '')[]).map((value) => <button key={value} type="button" aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }} className={`min-h-11 shrink-0 rounded-xl px-4 text-sm font-semibold transition focus-visible:outline-blue-600 ${status === value ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{value ? returnStatuses[value].label : 'Tất cả'}</button>)}</div>}
      <div className="space-y-4 p-5"><div className="flex flex-wrap gap-3">
        <form className="flex min-w-0 flex-1 gap-2" onSubmit={(event) => { event.preventDefault(); setSearch(input.trim()); setPage(1); }}><label className="relative min-w-0 flex-1"><Search className="absolute left-3 top-3 h-5 w-5 text-slate-400" aria-hidden="true" /><input aria-label="Tìm kiếm phiếu trả hàng" type="search" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Tìm yêu cầu trả hàng…" className={`${fieldClass} !pl-10`} /></label><button className={secondaryClass} type="submit">Tìm</button></form>
        {admin && <select aria-label="Trạng thái phiếu trả hàng" className={`${fieldClass} sm:!w-[210px]`} value={status} onChange={(event) => { setStatus(event.target.value as ReturnStatus | ''); setPage(1); }}><option value="">Tất cả trạng thái</option>{Object.entries(returnStatuses).map(([value, info]) => <option key={value} value={value}>{info.label}</option>)}</select>}
        <select aria-label="Sắp xếp theo ngày yêu cầu" className={`${fieldClass} sm:!w-[160px]`} value={String(descending)} onChange={(event) => { setDescending(event.target.value === 'true'); setPage(1); }}><option value="true">Mới nhất</option><option value="false">Cũ nhất</option></select>
      </div>{admin && <div className="flex flex-wrap items-end gap-3"><label className="min-w-0 flex-1 text-sm text-slate-600 sm:max-w-[230px]">Ngày yêu cầu từ<input type="date" value={from} max={to || undefined} aria-invalid={!datesValid} aria-describedby={!datesValid ? 'return-date-error' : undefined} onChange={(event) => { setFrom(event.target.value); setPage(1); }} className={`${fieldClass} mt-1.5`} /></label><label className="min-w-0 flex-1 text-sm text-slate-600 sm:max-w-[230px]">Đến ngày<input type="date" value={to} min={from || undefined} aria-invalid={!datesValid} aria-describedby={!datesValid ? 'return-date-error' : undefined} onChange={(event) => { setTo(event.target.value); setPage(1); }} className={`${fieldClass} mt-1.5`} /></label></div>}
        <button type="button" className="min-h-11 text-sm font-semibold text-blue-700 hover:underline" onClick={reset}>Xóa bộ lọc</button>
        {!datesValid && <p id="return-date-error" role="alert" className="text-sm text-red-700">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>}
      </div>
      {!datesValid ? <EmptyState title="Kiểm tra khoảng ngày" description="Điều chỉnh khoảng ngày để xem yêu cầu trả hàng." /> : list.isError ? <div className="p-5"><ErrorState error={list.error} retry={() => void list.refetch()} /></div> : list.isPending ? <LoadingState /> : !list.data?.items.length ? <EmptyState title="Chưa có yêu cầu trả hàng phù hợp" description="Các yêu cầu sẽ xuất hiện tại đây. Hãy thử thay đổi bộ lọc hoặc tìm kiếm." /> : admin ?
        <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="border-y border-slate-100 bg-slate-50 text-slate-600"><tr>{['Mã đơn', 'Khách hàng', 'Lý do', 'Số dòng hàng', 'Trạng thái', 'Ngày yêu cầu', 'Thao tác'].map((title) => <th scope="col" className="px-5 py-4 font-semibold" key={title}>{title}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{list.data.items.map((item) => <tr key={item.id} className="hover:bg-blue-50/30"><td className="px-5 py-5"><Link to={`/admin/orders/${encodeURIComponent(item.orderId)}`} className="font-bold text-blue-700 hover:underline">{item.orderCode}</Link></td><td className="max-w-[230px] break-words px-5 py-5"><p className="font-semibold">{item.customerName}</p><p className="mt-1 break-all text-xs text-slate-500">{item.customerEmail}</p></td><td className="max-w-[260px] px-5 py-5"><p className="line-clamp-2 break-words" title={item.reason}>{item.reason}</p></td><td className="px-5 py-5 tabular-nums">{item.itemCount}</td><td className="px-5 py-5"><ReturnBadge status={item.status} /></td><td className="whitespace-nowrap px-5 py-5 text-slate-600">{dateText(item.requestedAt)}</td><td className="px-5 py-5"><Link to={detailPath(item.id)} className={secondaryClass}>Xem & xử lý</Link></td></tr>)}</tbody></table></div>
        : <div className="divide-y divide-slate-100 border-t border-slate-100">{list.data.items.map((item) => <article key={item.id} className="p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><Link to={detailPath(item.id)} className="font-bold text-blue-700 hover:underline">Đơn hàng #{item.orderCode}</Link><ReturnBadge status={item.status} /></div><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{item.reason}</p>{item.status === 'Rejected' && <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-800"><strong>Lý do từ chối: </strong>{item.rejectionReason || 'Cửa hàng chưa cung cấp lý do. Vui lòng liên hệ để được hỗ trợ.'}</p>}<div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs leading-6 text-slate-500">{item.itemCount} dòng sản phẩm · Gửi {dateText(item.requestedAt)}</p><Link to={detailPath(item.id)} className={secondaryClass}>Xem chi tiết<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link></div></article>)}</div>}
      {datesValid && list.data && !list.isError && <Pagination page={page} size={size} total={list.data.totalCount} pages={list.data.totalPages} busy={list.isFetching} onPage={setPage} onSize={(value) => { setSize(value); setPage(1); }} />}
    </section>
    {list.isError && dismissedError !== list.errorUpdatedAt && <Notice error message={apiError(list.error)} onClose={() => setDismissedError(list.errorUpdatedAt)} />}
  </>;
}
