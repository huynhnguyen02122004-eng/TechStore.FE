import { useStaffAccess } from '../../../shared/auth/useStaffAccess';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, CheckCircle2, ClipboardList, Info, Mail, MapPin, PackageCheck, Pencil, Phone, XCircle } from 'lucide-react';
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';
import { goodsReceiptsApi } from '../../../shared/api/endpoints/goodsReceiptsApi';
import { AdminModal, dangerClass, ErrorState, LoadingState, Notice, panelClass, secondaryClass, successClass } from '../../../shared/components/AdminDataUI';
import { apiError, dateText } from '../../../shared/components/adminDataUtils';
import { ReceiptBadge } from './components/ReceiptBadge';
import { money } from './receiptHelpers';

export function GoodsReceiptDetailPage() {
  const { canManage } = useStaffAccess();
  const { id = '' } = useParams();
  const { request, accountId, enabled, isCurrentSession } = useAuthenticatedRequest();
  const client = useQueryClient();
  const location = useLocation();
  const [confirmation, setConfirmation] = useState<'complete' | 'cancel' | null>(null);
  const [notice, setNotice] = useState<{ message: string; error?: boolean } | null>(() => typeof location.state?.notice === 'string' ? { message: location.state.notice } : null);
  const detail = useQuery({ queryKey: ['goods-receipt', accountId, id], queryFn: () => request((token) => goodsReceiptsApi.get(token, id)), enabled: enabled && Boolean(id), retry: false });
  const receipt = detail.data;
  const action = useMutation({
    mutationFn: async (type: 'complete' | 'cancel') => {
      if (receipt?.status !== 'Draft') throw new Error('Chỉ có thể thực hiện thao tác này với phiếu nháp.');
      if (type === 'complete') return request((token) => goodsReceiptsApi.complete(token, id));
      await request((token) => goodsReceiptsApi.cancel(token, id));
      return null;
    },
    onSuccess: (updated, type) => { if (!isCurrentSession()) return;
      if (updated) client.setQueryData(['goods-receipt', accountId, id], updated);
      else if (receipt) client.setQueryData(['goods-receipt', accountId, id], { ...receipt, status: 'Cancelled' });
      void client.invalidateQueries({ queryKey: ['goods-receipts'] });
      void client.invalidateQueries({ queryKey: ['goods-receipt', accountId, id] });
      void client.invalidateQueries({ queryKey: ['inventory'] });
      setConfirmation(null);
      setNotice({ message: type === 'complete' ? 'Đã hoàn thành nhập kho. Số lượng hàng đã được cộng vào tồn kho.' : 'Đã hủy phiếu nháp. Tồn kho không thay đổi.' });
    },
    onError: (error) => {
      setConfirmation(null);
      setNotice({ message: apiError(error), error: true });
      void client.invalidateQueries({ queryKey: ['goods-receipt', accountId, id] });
    },
  });
  const total = receipt?.items.reduce((sum, item) => sum + item.lineTotal, 0) ?? 0;

  return <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-4 py-7 text-slate-900 sm:px-6 lg:px-8"><div className="mx-auto max-w-[1500px] space-y-6">
    <Link to="/admin/goods-receipts" className="inline-block text-sm font-semibold text-blue-700 hover:underline">Danh sách phiếu nhập</Link>
    {detail.isPending ? <LoadingState /> : detail.isError ? <ErrorState error={detail.error} retry={() => void detail.refetch()} /> : receipt && <>
      <header className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center"><div><div className="flex flex-wrap items-center gap-3"><h1 className="break-all text-2xl font-extrabold sm:text-3xl">{receipt.receiptCode}</h1><ReceiptBadge status={receipt.status} /></div><p className="mt-2 text-sm text-slate-600">Tạo lúc {dateText(receipt.createdAt)} · {receipt.createdByUserName || 'Chưa có tên người tạo'}</p></div>{canManage && receipt.status === 'Draft' && <div className="flex flex-wrap gap-2"><button type="button" disabled={action.isPending} className={`${secondaryClass} !text-red-700`} onClick={() => { action.reset(); setConfirmation('cancel'); }}><XCircle className="h-4 w-4" aria-hidden="true" />Hủy phiếu</button><Link to={`/admin/goods-receipts/${id}/edit`} className={secondaryClass}><Pencil className="h-4 w-4" aria-hidden="true" />Chỉnh sửa</Link><button type="button" disabled={action.isPending} className={successClass} onClick={() => { action.reset(); setConfirmation('complete'); }}><PackageCheck className="h-4 w-4" aria-hidden="true" />Hoàn thành nhập kho</button></div>}</header>
      <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-6 ${receipt.status === 'Draft' ? 'border-amber-200 bg-amber-50 text-amber-900' : receipt.status === 'Completed' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-100 text-slate-700'}`}><Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><p>{receipt.status === 'Draft' ? 'Phiếu đang ở trạng thái nháp, chưa cộng tồn kho. Chờ chủ shop hoặc quản trị viên kiểm tra và xác nhận.' : receipt.status === 'Completed' ? 'Phiếu đã nhập kho thành công. Thông tin được lưu để tra cứu và không thể chỉnh sửa hoặc hủy.' : 'Phiếu đã hủy và không làm thay đổi tồn kho. Không thể chỉnh sửa hoặc hoàn thành lại phiếu này.'}</p></div>
      {receipt.status === 'Draft' && receipt.supplier.status === 'INACTIVE' && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800">Nhà cung cấp đã ngưng hợp tác. Hãy chỉnh sửa phiếu và chọn nhà cung cấp đang hợp tác trước khi hoàn thành.</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <section className={`${panelClass} p-5 sm:p-6`}><h2 className="mb-5 flex items-center gap-2 font-bold"><Building2 className="h-5 w-5 text-blue-600" aria-hidden="true" />Nhà cung cấp</h2><div className="flex flex-wrap items-center gap-3"><h3 className="text-lg font-bold">{receipt.supplier.name}</h3><span className={`rounded-full px-3 py-1 text-sm ${receipt.supplier.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{receipt.supplier.status === 'ACTIVE' ? 'Đang hợp tác' : 'Ngưng hợp tác'}</span></div><div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2"><p className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0" aria-hidden="true" />{receipt.supplier.phone || 'Chưa có số điện thoại'}</p><p className="flex items-center gap-2 break-all"><Mail className="h-4 w-4 shrink-0" aria-hidden="true" />{receipt.supplier.email || 'Chưa có email'}</p><p className="flex items-start gap-2 sm:col-span-2"><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />{receipt.supplier.address || 'Chưa có địa chỉ'}</p></div></section>
          <section className={`${panelClass} overflow-hidden`}><div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5"><h2 className="flex items-center gap-2 font-bold"><ClipboardList className="h-5 w-5 text-blue-600" aria-hidden="true" />Chi tiết hàng nhập</h2><span className="text-sm text-slate-600">{receipt.items.length} mặt hàng</span></div><div className="overflow-x-auto"><table className="w-full min-w-[730px] text-left text-sm"><thead className="bg-slate-50 text-slate-600"><tr>{['Sản phẩm / Biến thể', 'SKU', 'Số lượng', 'Đơn giá nhập', 'Thành tiền'].map((label) => <th scope="col" key={label} className="px-5 py-3.5 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{receipt.items.map((item) => <tr key={item.id}><td className="max-w-[260px] px-5 py-5"><p className="break-words font-semibold">{item.productName}</p><p className="mt-1 text-slate-600">{item.variantName}</p></td><td className="break-all px-5 py-5 font-mono text-xs text-slate-600">{item.sku}</td><td className="px-5 py-5 text-right tabular-nums">{item.quantity.toLocaleString('vi-VN')}</td><td className="whitespace-nowrap px-5 py-5 text-right tabular-nums">{money(item.unitCost)}</td><td className="whitespace-nowrap px-5 py-5 text-right font-semibold tabular-nums">{money(item.lineTotal)}</td></tr>)}</tbody><tfoot className="border-t border-slate-200 bg-blue-50/50"><tr><th scope="row" colSpan={4} className="px-5 py-5 text-left">Tổng giá trị phiếu nhập</th><td className="whitespace-nowrap px-5 py-5 text-right text-lg font-extrabold text-blue-700">{money(total)}</td></tr></tfoot></table></div></section>
          <section className={`${panelClass} p-6`}><h2 className="font-bold">Ghi chú</h2><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{receipt.note || 'Không có ghi chú cho phiếu nhập này.'}</p></section>
        </div>
        <aside className={`${panelClass} p-6`}><h2 className="font-bold">Thông tin phiếu</h2><dl className="mt-5 space-y-5 text-sm">{[
          ['Người tạo', receipt.createdByUserName || 'Chưa cập nhật'],
          ['Ngày tạo', dateText(receipt.createdAt)],
          ['Cập nhật lần cuối', dateText(receipt.updatedAt)],
          ['Ngày nhập kho', receipt.receivedAt ? dateText(receipt.receivedAt) : 'Chưa nhập kho'],
          ['Tổng số lượng', receipt.items.reduce((sum, item) => sum + item.quantity, 0).toLocaleString('vi-VN')],
        ].map(([label, value]) => <div key={label}><dt className="text-slate-500">{label}</dt><dd className="mt-1.5 font-semibold">{value}</dd></div>)}</dl><div className="mt-6 border-t border-slate-100 pt-5"><p className="text-sm text-slate-600">Tổng giá trị nhập</p><p className="mt-2 break-words text-2xl font-extrabold text-blue-700">{money(total)}</p></div>{receipt.status === 'Completed' && <p className="mt-5 flex items-center gap-2 text-sm font-medium text-emerald-800"><CheckCircle2 className="h-5 w-5" aria-hidden="true" />Đã ghi nhận vào tồn kho</p>}</aside>
      </div>
    </>}
  </div>
    {canManage && confirmation && <AdminModal title={confirmation === 'complete' ? 'Hoàn thành nhập kho?' : 'Hủy phiếu nháp?'} description={confirmation === 'complete' ? 'Sau khi hoàn thành, tồn kho sẽ được cộng và không thể sửa phiếu. Vui lòng kiểm tra hàng thực nhận trước khi xác nhận.' : 'Phiếu sẽ chuyển sang trạng thái đã hủy. Bạn không thể sửa hoặc hoàn thành lại phiếu này. Tồn kho không thay đổi.'} busy={action.isPending} onClose={() => setConfirmation(null)}><div className="mb-5 rounded-xl bg-slate-50 p-4 text-sm"><p className="font-bold">{receipt?.receiptCode}</p><p className="mt-1 text-slate-600">{receipt?.supplier.name}</p><p className="mt-3 font-semibold">Giá trị phiếu: {money(total)}</p></div><div className="flex flex-wrap justify-end gap-3"><button type="button" disabled={action.isPending} className={secondaryClass} onClick={() => setConfirmation(null)}>Quay lại</button><button type="button" disabled={action.isPending || receipt?.status !== 'Draft'} className={confirmation === 'complete' ? successClass : dangerClass} onClick={() => action.mutate(confirmation)}>{action.isPending ? 'Đang xử lý…' : confirmation === 'complete' ? 'Xác nhận nhập kho' : 'Xác nhận hủy phiếu'}</button></div></AdminModal>}
    {notice && <Notice {...notice} onClose={() => setNotice(null)} />}
  </main>;
}
