import { ReceiptBadge } from './components/ReceiptBadge';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, ClipboardList, Eye, FilePlus2, PackageCheck, Search } from "lucide-react";
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';
import { goodsReceiptsApi } from '../../../shared/api/endpoints/goodsReceiptsApi';
import type { GoodsReceiptStatus, GoodsReceiptsQuery } from '../../../shared/api/dto/goodsReceipts.dto';
import { EmptyState, ErrorState, fieldClass, LoadingState, Pagination, panelClass, primaryClass, secondaryClass } from '../../../shared/components/AdminDataUI';
import { dateText } from '../../../shared/components/adminDataUtils';
import { SupplierSelect } from './components/SupplierSelect';
import { dateBoundary, receiptStatuses, validDateRange } from './receiptHelpers';

export function GoodsReceiptManagementPage() {
  const { request, accountId, enabled } = useAuthenticatedRequest();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [status, setStatus] = useState<GoodsReceiptStatus | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [descending, setDescending] = useState(true);
  const datesValid = validDateRange(from, to);
  const params: GoodsReceiptsQuery = { pageNumber: page, pageSize: size, searchTerm: search || undefined, supplierId: supplierId || undefined, status: status || undefined, sortBy: 'createdat', isDescending: descending, fromDate: dateBoundary(from, false), toDate: dateBoundary(to, true) };
  const list = useQuery({ queryKey: ['goods-receipts', accountId, params], queryFn: () => request((token) => goodsReceiptsApi.list(token, params)), enabled: enabled && datesValid, retry: false });
  const reset = () => { setSearchInput(''); setSearch(''); setSupplierId(''); setStatus(''); setFrom(''); setTo(''); setPage(1); };

  return <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-4 py-7 text-slate-900 sm:px-6 lg:px-8"><div className="mx-auto max-w-[1600px] space-y-6">
    <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Kho vận / Nhập hàng</p><h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Phiếu nhập kho</h1><p className="mt-2 text-sm leading-6 text-slate-600">Theo dõi hàng nhập từ bản nháp đến khi hoàn tất vào kho.</p></div><Link to="/admin/goods-receipts/create" className={primaryClass}><FilePlus2 className="h-5 w-5" aria-hidden="true" />Tạo phiếu nhập</Link></header>
    <div className="grid gap-3 md:grid-cols-3">{[
      { icon: ClipboardList, title: 'Lập phiếu nháp', body: 'Chọn đối tác, mặt hàng và giá nhập.', color: 'bg-amber-50 text-amber-700' },
      { icon: PackageCheck, title: 'Kiểm tra & nhập kho', body: 'Hoàn thành phiếu để cộng tồn kho.', color: 'bg-blue-50 text-blue-700' },
      { icon: CheckCircle2, title: 'Lưu lịch sử nhập hàng', body: 'Phiếu hoàn thành được lưu để tra cứu.', color: 'bg-emerald-50 text-emerald-700' },
    ].map(({ icon: Icon, title, body, color }) => <div key={title} className={`${panelClass} flex items-start gap-3 p-4`}><span className={`rounded-xl p-3 ${color}`}><Icon className="h-5 w-5" aria-hidden="true" /></span><div><h2 className="text-sm font-bold">{title}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{body}</p></div></div>)}</div>
    <section className={`${panelClass} overflow-hidden`} aria-label="Danh sách phiếu nhập">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><h2 className="font-bold">Danh sách phiếu nhập</h2><button type="button" onClick={reset} className="text-sm font-semibold text-blue-700 hover:underline">Xóa bộ lọc</button></div>
      <div className="space-y-4 p-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(280px,1.3fr)_1fr_200px]">
          <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); setSearch(searchInput.trim()); setPage(1); }}><label className="relative flex-1"><Search className="absolute left-3 top-3 h-5 w-5 text-slate-400" aria-hidden="true" /><input type="search" aria-label="Tìm phiếu nhập" placeholder="Tìm mã phiếu, ghi chú…" className={`${fieldClass} !pl-10`} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} /></label><button type="submit" className={secondaryClass}>Tìm</button></form>
          <SupplierSelect value={supplierId} onChange={(value) => { setSupplierId(value); setPage(1); }} />
          <select aria-label="Trạng thái phiếu nhập" className={fieldClass} value={status} onChange={(event) => { setStatus(event.target.value as GoodsReceiptStatus | ''); setPage(1); }}><option value="">Tất cả trạng thái</option>{Object.entries(receiptStatuses).map(([value, info]) => <option key={value} value={value}>{info.label}</option>)}</select>
        </div>
        <div className="flex flex-wrap items-end gap-3"><label className="min-w-0 flex-1 text-sm text-slate-600 sm:max-w-[220px]">Ngày tạo từ<input type="date" aria-invalid={!datesValid} aria-describedby={!datesValid ? 'date-range-error' : undefined} value={from} max={to || undefined} onChange={(event) => { setFrom(event.target.value); setPage(1); }} className={`${fieldClass} mt-1.5`} /></label><label className="min-w-0 flex-1 text-sm text-slate-600 sm:max-w-[220px]">Đến ngày<input type="date" aria-invalid={!datesValid} aria-describedby={!datesValid ? 'date-range-error' : undefined} value={to} min={from || undefined} onChange={(event) => { setTo(event.target.value); setPage(1); }} className={`${fieldClass} mt-1.5`} /></label><label className="w-full text-sm text-slate-600 sm:ml-auto sm:w-[200px]">Sắp xếp<select className={`${fieldClass} mt-1.5`} value={String(descending)} onChange={(event) => { setDescending(event.target.value === 'true'); setPage(1); }}><option value="true">Mới nhất</option><option value="false">Cũ nhất</option></select></label></div>
        {!datesValid && <p id="date-range-error" role="alert" className="text-sm text-red-700">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>}
      </div>
      {!datesValid ? <EmptyState title="Kiểm tra khoảng ngày" description="Điều chỉnh ngày bắt đầu và ngày kết thúc để xem phiếu nhập." /> : list.isError ? <div className="p-5"><ErrorState error={list.error} retry={() => void list.refetch()} /></div> : list.isPending ? <LoadingState /> : !list.data?.items.length ? <EmptyState title="Chưa có phiếu nhập phù hợp" description="Tạo phiếu nhập mới để bắt đầu quản lý hàng nhập hoặc thử thay đổi bộ lọc."><Link to="/admin/goods-receipts/create" className={primaryClass}><FilePlus2 className="h-4 w-4" aria-hidden="true" />Tạo phiếu nhập</Link></EmptyState> : <div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="border-y border-slate-100 bg-slate-50 text-slate-600"><tr>{['Mã phiếu', 'Nhà cung cấp', 'Trạng thái', 'Ngày tạo', 'Ngày nhập kho', 'Thao tác'].map((label) => <th key={label} scope="col" className="px-5 py-3.5 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{list.data.items.map((receipt) => <tr key={receipt.id} className="transition hover:bg-blue-50/30"><td className="px-5 py-5"><Link className="font-bold text-blue-700 hover:underline" to={`/admin/goods-receipts/${receipt.id}`}>{receipt.receiptCode}</Link></td><td className="max-w-[250px] break-words px-5 py-5 font-medium">{receipt.supplierName}</td><td className="px-5 py-5"><ReceiptBadge status={receipt.status} /></td><td className="whitespace-nowrap px-5 py-5 text-slate-600">{dateText(receipt.createdAt)}</td><td className="whitespace-nowrap px-5 py-5 text-slate-600">{receipt.receivedAt ? dateText(receipt.receivedAt) : 'Chưa nhập kho'}</td><td className="px-5 py-5"><Link to={`/admin/goods-receipts/${receipt.id}`} className={secondaryClass}><Eye className="h-4 w-4" aria-hidden="true" />Chi tiết</Link></td></tr>)}</tbody></table></div>}
      {datesValid && list.data && !list.isError && <Pagination page={page} size={size} total={list.data.totalCount} pages={list.data.totalPages} busy={list.isFetching} onPage={setPage} onSize={(value) => { setSize(value); setPage(1); }} />}
    </section>
  </div></main>;
}
