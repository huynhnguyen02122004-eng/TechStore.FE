import { SupplierForm } from './components/SupplierForm';
import { useStaffAccess } from '../../../shared/auth/useStaffAccess';
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Mail, MapPin, Pencil, Phone, Plus, Search, UserRoundX } from "lucide-react";
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';
import { suppliersApi } from '../../../shared/api/endpoints/suppliersApi';
import type { SupplierResponse, SupplierStatus, UpdateSupplierRequest } from '../../../shared/api/dto/suppliers.dto';
import { AdminModal, dangerClass, EmptyState, ErrorState, fieldClass, LoadingState, Notice, Pagination, panelClass, primaryClass, secondaryClass } from '../../../shared/components/AdminDataUI';
import { apiError, dateText } from '../../../shared/components/adminDataUtils';

export function SupplierManagementPage() {
  const { canManage } = useStaffAccess();
  const { request, accountId, enabled, isCurrentSession } = useAuthenticatedRequest();
  const client = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<SupplierStatus | ''>('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [editor, setEditor] = useState<string | null>(null);
  const [target, setTarget] = useState<SupplierResponse | null>(null);
  const [notice, setNotice] = useState<{ message: string; error?: boolean } | null>(null);
  const params = { pageNumber: page, pageSize: size, searchTerm: search || undefined, status: status || undefined, sortBy: sort === 'name' ? 'name' : 'createdat', isDescending: sort === 'newest' };
  const list = useQuery({ queryKey: ['suppliers', accountId, params], queryFn: () => request((token) => suppliersApi.list(token, params)), enabled, retry: false });
  const detail = useQuery({ queryKey: ['supplier', accountId, editor], queryFn: () => request((token) => suppliersApi.get(token, editor!)), enabled: enabled && Boolean(editor && editor !== 'new'), retry: false });
  const refresh = () => { void client.invalidateQueries({ queryKey: ['suppliers'] }); void client.invalidateQueries({ queryKey: ['supplier'] }); };
  const save = useMutation({
    mutationFn: (data: UpdateSupplierRequest) => request((token) => {
      if (editor && editor !== 'new') return suppliersApi.update(token, editor, data);
      const { status: _status, ...body } = data;
      return suppliersApi.create(token, body);
    }),
    onSuccess: () => { if (!isCurrentSession()) return; refresh(); setEditor(null); setNotice({ message: 'Đã lưu thông tin nhà cung cấp.' }); },
    onError: (error) => setNotice({ message: apiError(error), error: true }),
  });
  const deactivate = useMutation({ mutationFn: (id: string) => request((token) => suppliersApi.deactivate(token, id)), onSuccess: () => { if (!isCurrentSession()) return; refresh(); setTarget(null); setNotice({ message: 'Đã ngưng hợp tác với nhà cung cấp. Bạn có thể khôi phục trong phần chỉnh sửa.' }); }, onError: (error) => setNotice({ message: apiError(error), error: true }) });
  const openEditor = (id: string) => { save.reset(); setEditor(id); };
  const resetFilters = () => { setSearch(''); setSearchInput(''); setStatus(''); setPage(1); };

  return <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-4 py-7 text-slate-900 sm:px-6 lg:px-8"><div className="mx-auto max-w-[1600px] space-y-6">
    <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Kho vận / Đối tác</p><h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Nhà cung cấp</h1><p className="mt-2 text-sm leading-6 text-slate-600">Quản lý đối tác cung ứng và thông tin liên hệ tại một nơi.</p></div>{canManage && <button type="button" onClick={() => openEditor('new')} className={primaryClass}><Plus className="h-5 w-5" aria-hidden="true" />Thêm nhà cung cấp</button>}</header>
    <div className="flex items-start gap-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-5"><span className="rounded-xl bg-white p-3 text-blue-600"><Building2 className="h-6 w-6" aria-hidden="true" /></span><div><h2 className="font-bold text-blue-950">Kết nối nguồn hàng, quản lý hợp tác</h2><p className="mt-1 text-sm leading-6 text-slate-600">Chỉ nhà cung cấp đang hợp tác mới có thể được chọn cho phiếu nhập kho. Lịch sử phiếu nhập được giữ lại khi ngưng hợp tác.</p></div></div>
    <section className={`${panelClass} overflow-hidden`} aria-label="Danh sách nhà cung cấp">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><h2 className="font-bold">Danh sách nhà cung cấp</h2><span className="rounded-lg bg-slate-100 px-3 py-1 text-sm text-slate-600">{list.data ? `${list.data.totalCount} kết quả` : 'Đang cập nhật'}</span></div>
      <div className="grid gap-3 p-5 lg:grid-cols-[minmax(280px,1fr)_220px_190px]">
        <form onSubmit={(event) => { event.preventDefault(); setSearch(searchInput.trim()); setPage(1); }} className="flex gap-2"><label className="relative flex-1"><Search className="absolute left-3 top-3 h-5 w-5 text-slate-400" aria-hidden="true" /><input type="search" aria-label="Tìm nhà cung cấp" placeholder="Tìm nhà cung cấp…" className={`${fieldClass} !pl-10`} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} /></label><button className={secondaryClass} type="submit">Tìm</button></form>
        <select aria-label="Lọc trạng thái hợp tác" className={fieldClass} value={status} onChange={(event) => { setStatus(event.target.value as SupplierStatus | ''); setPage(1); }}><option value="">Tất cả trạng thái</option><option value="ACTIVE">Đang hợp tác</option><option value="INACTIVE">Ngưng hợp tác</option></select>
        <select aria-label="Sắp xếp nhà cung cấp" className={fieldClass} value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option><option value="name">Tên A → Z</option></select>
      </div>
      {list.isError ? <div className="p-5"><ErrorState error={list.error} retry={() => void list.refetch()} /></div> : list.isPending ? <LoadingState /> : !list.data?.items.length ? <EmptyState title="Chưa có nhà cung cấp phù hợp" description="Thêm nhà cung cấp đầu tiên hoặc thay đổi bộ lọc để tìm đối tác của bạn."><button type="button" className={secondaryClass} onClick={resetFilters}>Xóa bộ lọc</button></EmptyState> : <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="border-y border-slate-100 bg-slate-50 text-slate-600"><tr>{['Nhà cung cấp', 'Liên hệ', 'Địa chỉ', 'Trạng thái', 'Ngày tạo', ...(canManage ? ['Thao tác'] : [])].map((label) => <th scope="col" key={label} className="px-5 py-3.5 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{list.data.items.map((supplier) => <tr key={supplier.id} className="transition hover:bg-blue-50/30">
        <td className="px-5 py-5"><div className="flex items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700">{supplier.name.slice(0, 2).toLocaleUpperCase('vi-VN')}</span><span className="max-w-[220px] break-words font-bold">{supplier.name}</span></div></td>
        <td className="px-5 py-5"><div className="space-y-2 text-slate-600"><div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{supplier.phone || 'Chưa có SĐT'}</div><div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span className="max-w-[220px] break-all">{supplier.email || 'Chưa có email'}</span></div></div></td>
        <td className="max-w-[250px] px-5 py-5"><div className="flex items-start gap-2 text-slate-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span className="break-words">{supplier.address || 'Chưa cập nhật'}</span></div></td>
        <td className="px-5 py-5"><span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${supplier.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{supplier.status === 'ACTIVE' ? 'Đang hợp tác' : 'Ngưng hợp tác'}</span></td>
        <td className="whitespace-nowrap px-5 py-5 text-slate-600">{dateText(supplier.createdAt)}</td>
        {canManage && <td className="px-5 py-5"><div className="flex gap-2"><button type="button" className={`${secondaryClass} !px-3`} onClick={() => openEditor(supplier.id)} aria-label={`Sửa ${supplier.name}`}><Pencil className="h-4 w-4" aria-hidden="true" />Sửa</button>{supplier.status === 'ACTIVE' && <button type="button" title="Ngưng hợp tác" aria-label={`Ngưng hợp tác với ${supplier.name}`} className={`${secondaryClass} !px-3 !text-red-700 hover:!bg-red-50`} onClick={() => { deactivate.reset(); setTarget(supplier); }}><UserRoundX className="h-4 w-4" /></button>}</div></td>}
      </tr>)}</tbody></table></div>}
      {list.data && !list.isError && <Pagination page={page} size={size} total={list.data.totalCount} pages={list.data.totalPages} busy={list.isFetching} onPage={setPage} onSize={(value) => { setSize(value); setPage(1); }} />}
    </section>
  </div>
    {editor && <AdminModal title={editor === 'new' ? 'Thêm nhà cung cấp' : 'Chỉnh sửa nhà cung cấp'} description="Thông tin chính xác giúp việc nhập hàng và liên hệ thuận tiện hơn." busy={save.isPending} onClose={() => setEditor(null)}>{editor !== 'new' && detail.isPending ? <LoadingState /> : editor !== 'new' && detail.isError ? <ErrorState error={detail.error} retry={() => void detail.refetch()} /> : <SupplierForm key={editor} supplier={editor === 'new' ? undefined : detail.data} busy={save.isPending} error={save.error} onSave={(data) => save.mutate(data)} onClose={() => setEditor(null)} />}</AdminModal>}
    {target && <AdminModal title="Ngưng hợp tác?" description={`Nhà cung cấp “${target.name}” sẽ không còn được chọn cho phiếu nhập mới. Các phiếu nháp liên quan cần đổi nhà cung cấp trước khi hoàn thành.`} busy={deactivate.isPending} onClose={() => setTarget(null)}>{deactivate.isError && <ErrorState error={deactivate.error} />}<div className="mt-4 flex justify-end gap-3"><button type="button" className={secondaryClass} disabled={deactivate.isPending} onClick={() => setTarget(null)}>Quay lại</button><button type="button" className={dangerClass} disabled={deactivate.isPending} onClick={() => deactivate.mutate(target.id)}>{deactivate.isPending ? 'Đang xử lý…' : 'Ngưng hợp tác'}</button></div></AdminModal>}
    {notice && <Notice {...notice} onClose={() => setNotice(null)} />}
  </main>;
}
