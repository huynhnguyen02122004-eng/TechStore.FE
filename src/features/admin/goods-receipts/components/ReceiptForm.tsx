import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, ClipboardList, Info, PackagePlus, Plus, Save, Search, Trash2 } from 'lucide-react';
import { useAuthenticatedRequest } from "../../../../shared/auth/useAuthenticatedRequest";
import { createAdminCatalogService } from "../../../../shared/api/endpoints/catalogApi";
import { goodsReceiptsApi } from "../../../../shared/api/endpoints/goodsReceiptsApi";
import type { GoodsReceiptDetailResponse } from "../../../../shared/api/dto/goodsReceipts.dto";
import { ErrorState, fieldClass, Notice, panelClass, primaryClass, secondaryClass } from "../../../../shared/components/AdminDataUI";
import { apiError } from "../../../../shared/components/adminDataUtils";
import { SupplierSelect } from "./SupplierSelect";
import { money, validateReceipt } from "../receiptHelpers";

interface ReceiptLine {
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  quantity: string;
  unitCost: string;
}

export function ReceiptForm({ receipt }: { receipt?: GoodsReceiptDetailResponse }) {
  const { request, accountId, enabled, isCurrentSession } = useAuthenticatedRequest();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [supplierId, setSupplierId] = useState(receipt?.supplier.id ?? '');
  const [supplierValid, setSupplierValid] = useState(false);
  const [note, setNote] = useState(receipt?.note ?? '');
  const [lines, setLines] = useState<ReceiptLine[]>(() => receipt?.items.map((item) => ({ ...item, quantity: String(item.quantity), unitCost: String(item.unitCost) })) ?? []);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [productPage, setProductPage] = useState(1);
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [validation, setValidation] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const products = useQuery({ queryKey: ['receipt-products', accountId, search, productPage], queryFn: () => request((token) => createAdminCatalogService(token).getProducts({ searchTerm: search, status: 'ACTIVE', pageNumber: productPage, pageSize: 20, sortBy: 'name', isDescending: false }, token)), enabled, retry: false });
  const variants = useQuery({ queryKey: ['receipt-variants', accountId, productId], queryFn: () => request((token) => createAdminCatalogService(token).getVariants(productId, {}, token)), enabled: enabled && Boolean(productId), retry: false });
  const selectedVariant = variants.data?.find((item) => item.id === variantId && item.status === 'ACTIVE');
  const selectedProduct = products.data?.items.find((item) => item.id === productId && item.status === 'ACTIVE');
  const activeVariants = variants.data?.filter((item) => item.status === 'ACTIVE') ?? [];
  const duplicate = lines.some((line) => line.variantId === variantId);
  const total = lines.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unitCost), 0);
  const totalQuantity = lines.reduce((sum, line) => sum + Number(line.quantity), 0);
  const save = useMutation({
    mutationFn: (body: Parameters<typeof goodsReceiptsApi.create>[1]) => request((token) => receipt ? goodsReceiptsApi.update(token, receipt.id, body) : goodsReceiptsApi.create(token, body)),
    onSuccess: (saved) => { if (!isCurrentSession()) return;
      void client.invalidateQueries({ queryKey: ['goods-receipts'] });
      client.setQueryData(['goods-receipt', accountId, saved.id], saved);
      navigate(`/admin/goods-receipts/${saved.id}`, { replace: true, state: { notice: receipt ? 'Đã lưu thay đổi phiếu nháp.' : 'Đã tạo phiếu nháp, chờ chủ shop hoặc quản trị viên xác nhận nhập kho.' } });
    },
    onError: (error) => setToast(apiError(error)),
  });
  const addLine = () => {
    if (!selectedVariant || !selectedProduct || duplicate || save.isPending) return;
    setLines((current) => [...current, { variantId: selectedVariant.id, sku: selectedVariant.sku, productName: selectedProduct.name, variantName: selectedVariant.variantName, quantity: '1', unitCost: '0' }]);
    setVariantId('');
    setValidation(null);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    const body = { supplierId, note: note.trim() || null, items: lines.map((line) => ({ variantId: line.variantId, quantity: line.quantity.trim() ? Number(line.quantity) : NaN, unitCost: line.unitCost.trim() ? Number(line.unitCost) : NaN })) };
    const error = !supplierValid ? 'Vui lòng chọn nhà cung cấp đang hợp tác và đợi tải dữ liệu hoàn tất.' : validateReceipt(body);
    setValidation(error);
    if (error) { setToast(error); return; }
    save.mutate(body);
  };
  const updateLine = (id: string, field: 'quantity' | 'unitCost', value: string) => setLines((current) => current.map((line) => line.variantId === id ? { ...line, [field]: value } : line));
  const runSearch = () => { setSearch(searchInput.trim()); setProductPage(1); setProductId(''); setVariantId(''); };

  return <form onSubmit={submit} className="space-y-6">
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-6">
        <section className={`${panelClass} p-5 sm:p-6`}><h2 className="mb-5 flex items-center gap-2 font-bold"><Building2 className="h-5 w-5 text-blue-600" aria-hidden="true" />Thông tin phiếu nhập</h2><div className="grid gap-5 md:grid-cols-2"><div><p className="mb-2 text-sm font-semibold">Nhà cung cấp <span className="text-red-600">*</span></p><SupplierSelect activeOnly value={supplierId} currentName={receipt?.supplier.name} onChange={setSupplierId} onValidityChange={setSupplierValid} disabled={save.isPending} /><Link to="/admin/suppliers" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-blue-700 hover:underline">Quản lý nhà cung cấp (tab mới)</Link></div><label className="block text-sm font-semibold">Ghi chú<textarea rows={3} value={note} disabled={save.isPending} onChange={(event) => setNote(event.target.value)} className={`${fieldClass} mt-2 resize-y`} placeholder="Thông tin lô hàng, chứng từ hoặc lưu ý…" /></label></div></section>
        <section className={`${panelClass} overflow-hidden`}><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5"><h2 className="flex items-center gap-2 font-bold"><PackagePlus className="h-5 w-5 text-blue-600" aria-hidden="true" />Hàng hóa nhập kho</h2><span className="rounded-lg bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">{lines.length} mặt hàng</span></div>
          <fieldset disabled={save.isPending} className="space-y-4 border-b border-slate-100 bg-slate-50/70 p-5">
            <div className="flex flex-wrap gap-2"><label className="relative min-w-[160px] flex-1"><Search className="absolute left-3 top-3 h-5 w-5 text-slate-400" aria-hidden="true" /><input type="search" className={`${fieldClass} !pl-10`} aria-label="Tìm sản phẩm để nhập kho" placeholder="Tìm sản phẩm theo tên…" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); runSearch(); } }} /></label><button type="button" className={secondaryClass} onClick={runSearch}>Tìm sản phẩm</button></div>
            <div className="grid gap-3 lg:grid-cols-2"><label className="text-sm font-medium">Sản phẩm<select value={productId} disabled={products.isPending || products.isError} onChange={(event) => { setProductId(event.target.value); setVariantId(''); }} className={`${fieldClass} mt-2`}><option value="">{products.isPending ? 'Đang tải sản phẩm…' : 'Chọn sản phẩm'}</option>{products.data?.items.filter((item) => item.status === 'ACTIVE').map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label><label className="text-sm font-medium">Biến thể / SKU<select value={variantId} disabled={!productId || variants.isPending || variants.isError} onChange={(event) => setVariantId(event.target.value)} className={`${fieldClass} mt-2`}><option value="">{productId && variants.isPending ? 'Đang tải biến thể…' : 'Chọn biến thể đang hoạt động'}</option>{activeVariants.map((variant) => <option key={variant.id} value={variant.id} disabled={lines.some((line) => line.variantId === variant.id)}>{variant.variantName} · {variant.sku}{lines.some((line) => line.variantId === variant.id) ? ' (đã thêm)' : ''}</option>)}</select></label></div>
            {products.isError && <ErrorState error={products.error} retry={() => void products.refetch()} />}
            {productId && variants.isError && <ErrorState error={variants.error} retry={() => void variants.refetch()} />}
            {products.data?.items.length === 0 && <p className="text-sm text-slate-600">Không tìm thấy sản phẩm đang hoạt động. Thử từ khóa khác.</p>}
            {productId && variants.isSuccess && !activeVariants.length && <p className="text-sm text-amber-800">Sản phẩm này chưa có biến thể đang hoạt động.</p>}
            <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">{products.data && products.data.totalPages > 1 && <><span>Trang sản phẩm {productPage}/{products.data.totalPages}</span><button type="button" className="rounded-lg border bg-white px-3 py-2 disabled:opacity-40" disabled={productPage <= 1 || products.isFetching} onClick={() => { setProductPage((page) => page - 1); setProductId(''); setVariantId(''); }}>Trước</button><button type="button" className="rounded-lg border bg-white px-3 py-2 disabled:opacity-40" disabled={productPage >= products.data.totalPages || products.isFetching} onClick={() => { setProductPage((page) => page + 1); setProductId(''); setVariantId(''); }}>Sau</button></>}</div><button type="button" disabled={!selectedVariant || !selectedProduct || duplicate || products.isError || variants.isError} onClick={addLine} className={primaryClass}><Plus className="h-4 w-4" aria-hidden="true" />Thêm vào phiếu</button></div>
          </fieldset>
          {!lines.length ? <div className="px-6 py-12 text-center"><ClipboardList className="mx-auto h-9 w-9 text-slate-300" aria-hidden="true" /><h3 className="mt-3 font-semibold">Phiếu nhập chưa có mặt hàng</h3><p className="mt-2 text-sm text-slate-600">Chọn sản phẩm và biến thể ở trên để bắt đầu.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[740px] text-left text-sm"><thead className="bg-slate-50 text-slate-600"><tr>{['Sản phẩm / Biến thể', 'Số lượng', 'Đơn giá nhập (₫)', 'Thành tiền', ''].map((label, index) => <th scope="col" key={index} className="px-4 py-3 font-semibold">{label || <span className="sr-only">Xóa mặt hàng</span>}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{lines.map((line) => <tr key={line.variantId}><td className="max-w-[260px] px-4 py-4"><p className="break-words font-semibold">{line.productName}</p><p className="mt-1 text-slate-600">{line.variantName}</p><p className="mt-1 break-all font-mono text-xs text-slate-500">{line.sku}</p></td><td className="w-28 px-4 py-4"><input required type="number" min={1} max={2147483647} step={1} disabled={save.isPending} value={line.quantity} onChange={(event) => updateLine(line.variantId, 'quantity', event.target.value)} aria-label={`Số lượng ${line.sku}`} className={`${fieldClass} !w-24 text-right`} /></td><td className="w-40 px-4 py-4"><input required type="number" min={0} step="any" disabled={save.isPending} value={line.unitCost} onChange={(event) => updateLine(line.variantId, 'unitCost', event.target.value)} aria-label={`Đơn giá nhập ${line.sku}`} className={`${fieldClass} !w-36 text-right`} /></td><td className="whitespace-nowrap px-4 py-4 text-right font-semibold tabular-nums">{money(Number(line.quantity) * Number(line.unitCost))}</td><td className="px-4 py-4"><button type="button" disabled={save.isPending} className={`${secondaryClass} !px-3 !text-red-600`} aria-label={`Xóa ${line.sku} khỏi phiếu`} onClick={() => setLines((current) => current.filter((item) => item.variantId !== line.variantId))}><Trash2 className="h-4 w-4" /></button></td></tr>)}</tbody></table></div>}
        </section>
      </div>
      <aside className={`${panelClass} space-y-5 p-6 xl:sticky xl:top-24`}><h2 className="font-bold">Tổng hợp phiếu nhập</h2><dl className="space-y-4 text-sm"><div className="flex justify-between"><dt className="text-slate-600">Số mặt hàng</dt><dd className="font-semibold">{lines.length}</dd></div><div className="flex justify-between"><dt className="text-slate-600">Tổng số lượng</dt><dd className="font-semibold tabular-nums">{totalQuantity.toLocaleString('vi-VN')}</dd></div><div className="border-t border-slate-100 pt-5"><dt className="text-slate-600">Tổng giá trị nhập</dt><dd aria-live="polite" className="mt-2 break-words text-2xl font-extrabold tabular-nums text-blue-700">{money(total)}</dd></div></dl><p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-900"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />Tồn kho được cập nhật khi chủ shop hoặc quản trị viên xác nhận phiếu.</p>{validation && <p role="alert" className="text-sm text-red-700">{validation}</p>}{save.isError && <ErrorState error={save.error} />}<button type="submit" disabled={save.isPending || !lines.length || !supplierValid} className={`${primaryClass} w-full`}><Save className="h-4 w-4" aria-hidden="true" />{save.isPending ? 'Đang lưu…' : receipt ? 'Lưu thay đổi' : 'Lưu phiếu nháp'}</button><button type="button" disabled={save.isPending} className={`${secondaryClass} w-full`} onClick={() => navigate(receipt ? `/admin/goods-receipts/${receipt.id}` : '/admin/goods-receipts')}>Quay lại</button></aside>
    </div>
    {toast && <Notice message={toast} error onClose={() => setToast(null)} />}
  </form>;
}
