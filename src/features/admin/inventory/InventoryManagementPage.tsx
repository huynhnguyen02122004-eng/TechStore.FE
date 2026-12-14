import { InventoryDetailDialog } from './components/InventoryDetailDialog';
import { InventoryAdjustDialog } from './components/InventoryAdjustDialog';
import { InventoryThresholdDialog } from './components/InventoryThresholdDialog';
import { PAGE_SIZE, getError, stockStatus } from "./inventoryHelpers";
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { getCurrentAccessToken } from '../../../shared/auth/authSession';
import { useStaffAccess } from '../../../shared/auth/useStaffAccess';
import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, AlertTriangle, ChevronLeft, ChevronRight, Eye, PackageCheck, Search, SlidersHorizontal } from "lucide-react";
import type { InventoryAdjustPayload, InventoryDetailResponse, InventoryItem, InventoryQuery } from '../../../shared/api/dto/inventory.dto';
import { inventoryService } from '../../../shared/api/endpoints/inventoryApi';

export function InventoryManagementPage() {
  const { canManage } = useStaffAccess();
  const token = getCurrentAccessToken() || '';
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showLowStock, setShowLowStock] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [sortBy, setSortBy] = useState<InventoryQuery['sortBy']>('updatedat');
  const [isDescending, setIsDescending] = useState(true);
  const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null);
  const [thresholdTarget, setThresholdTarget] = useState<InventoryItem | null>(null);
  const [detailTarget, setDetailTarget] = useState<InventoryItem | null>(null);
  const [detail, setDetail] = useState<InventoryDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [adjustQuantity, setAdjustQuantity] = useState(0);
  const [adjustReason, setAdjustReason] = useState('');
  const [threshold, setThreshold] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoaded(false);
    const query: InventoryQuery = { pageNumber, pageSize: PAGE_SIZE, searchTerm, sortBy, isDescending };
    (showLowStock ? retryWithRefreshedSession(token, (validToken) => inventoryService.getLowStock(validToken, query)) : retryWithRefreshedSession(token, (validToken) => inventoryService.getAll(validToken, query)))
      .then((data) => {
        if (!active) return;
        setItems(data.items);
        setTotalCount(data.totalCount);
        setTotalPages(Math.max(1, data.totalPages));
        setError(null);
      })
      .catch((reason) => {
        if (!active) return;
        setError(getError(reason));
        setItems([]);
        setTotalCount(0);
        setTotalPages(1);
      })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [token, showLowStock, pageNumber, searchTerm, sortBy, isDescending, reload]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setPageNumber(1);
      setSearchTerm(search.trim());
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const detailVariantId = detailTarget?.variantId;

  useEffect(() => {
    if (!detailVariantId) return;
    let active = true;
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    retryWithRefreshedSession(token, (validToken) => inventoryService.getByVariantId(validToken, detailVariantId))
      .then((data) => { if (active) setDetail(data); })
      .catch((reason) => { if (active) setDetailError(getError(reason)); })
      .finally(() => { if (active) setDetailLoading(false); });
    return () => { active = false; };
  }, [token, detailVariantId]);

  const openAdjust = (item: InventoryItem) => {
    setAdjustTarget(item);
    setAdjustQuantity(item.onHand);
    setAdjustReason('');
    setFormError(null);
  };

  const submitAdjust = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!adjustTarget) return;
    if (!Number.isInteger(adjustQuantity) || adjustQuantity < 0 || adjustQuantity > 2147483647) {
      setFormError('Tồn kho mới phải là số nguyên từ 0 đến 2147483647.');
      return;
    }
    const reason = adjustReason.trim();
    if (!reason) {
      setFormError('Vui lòng nhập lý do điều chỉnh tồn kho.');
      return;
    }
    setWorking(true);
    setFormError(null);
    setNotice(null);
    try {
      const payload: InventoryAdjustPayload = {
        variantId: adjustTarget.variantId,
        newOnHand: adjustQuantity,
        reason,
      };
      await retryWithRefreshedSession(token, (validToken) => inventoryService.adjust(validToken, payload));
      setAdjustTarget(null);
      setAdjustReason('');
      setPageNumber(1);
      setReload((value) => value + 1);
      setNotice(`Đã điều chỉnh tồn kho cho ${adjustTarget.productName} - ${adjustTarget.sku}.`);
    } catch (reason) {
      setFormError(getError(reason));
    } finally {
      setWorking(false);
    }
  };

  const openThreshold = (item: InventoryItem) => {
    setThresholdTarget(item);
    setThreshold(item.lowStockThreshold);
    setFormError(null);
  };

  const submitThreshold = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!thresholdTarget) return;
    if (!Number.isInteger(threshold) || threshold < 0) {
      setFormError('Ngưỡng cảnh báo phải là số nguyên không âm.');
      return;
    }
    setWorking(true);
    setFormError(null);
    setNotice(null);
    try {
      await retryWithRefreshedSession(token, (validToken) => inventoryService.updateThreshold(validToken, thresholdTarget.variantId, threshold));
      setThresholdTarget(null);
      setPageNumber(1);
      setReload((value) => value + 1);
      setNotice(`Đã cập nhật ngưỡng cảnh báo cho ${thresholdTarget.productName} - ${thresholdTarget.sku}.`);
    } catch (reason) {
      setFormError(getError(reason));
    } finally {
      setWorking(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-6 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Quản trị hệ thống</p><h1 className="mt-1 text-2xl font-extrabold">Quản lý tồn kho</h1><p className="mt-1 text-sm text-slate-500">Theo dõi tồn kho và thiết lập ngưỡng cảnh báo.</p></div>
          <button type="button" onClick={() => setReload((value) => value + 1)} className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700">Tải lại</button>
        </div>
        {error && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4" /><span>{error}</span></div>}
        {notice && <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><PackageCheck className="h-5 w-5" /></div>
              <div><h2 className="font-bold">Danh sách tồn kho</h2><p className="text-xs text-slate-500">{totalCount} biến thể</p></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { setPageNumber(1); setShowLowStock(false); }} className={`h-10 rounded-xl px-3 text-xs font-bold ${showLowStock ? 'border border-slate-200 bg-white text-slate-600' : 'bg-blue-600 text-white'}`}>Tất cả</button>
              <button type="button" onClick={() => { setPageNumber(1); setShowLowStock(true); }} className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${showLowStock ? 'bg-amber-500 text-white' : 'border border-amber-200 bg-amber-50 text-amber-700'}`}><AlertTriangle className="h-4 w-4" />Sắp hết hàng</button>
              <label className="relative block w-56"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm sản phẩm hoặc SKU" className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm" /></label>
              <select aria-label="Sắp xếp tồn kho" value={sortBy} onChange={(event) => { setSortBy(event.target.value as InventoryQuery['sortBy']); setPageNumber(1); }} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs">
                <option value="updatedat">Cập nhật</option><option value="sku">SKU</option><option value="productname">Tên sản phẩm</option><option value="onhand">Tồn thực tế</option><option value="available">Khả dụng</option>
              </select>
              <button type="button" aria-pressed={isDescending} onClick={() => { setIsDescending((value) => !value); setPageNumber(1); }} className="h-10 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600">{isDescending ? 'Giảm dần' : 'Tăng dần'}</button>
            </div>
          </div>
          {!loaded ? (
            <div className="space-y-3 p-5">{[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
          ) : items.length === 0 ? (
            <div className="px-5 py-14 text-center"><PackageCheck className="mx-auto h-10 w-10 text-slate-400" /><h3 className="mt-3 font-semibold">Không có dữ liệu tồn kho</h3></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px] border-collapse text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500"><tr><th className="px-5 py-3">SKU</th><th className="px-5 py-3">Sản phẩm</th><th className="px-5 py-3">Tồn thực tế</th><th className="px-5 py-3">Đang giữ</th><th className="px-5 py-3">Khả dụng</th><th className="px-5 py-3">Ngưỡng cảnh báo</th><th className="px-5 py-3">Cảnh báo</th><th className="px-5 py-3 text-right">Thao tác</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const status = stockStatus(item);
                    return (
                      <tr key={item.variantId} className="hover:bg-blue-50/40">
                        <td className="px-5 py-4 font-mono text-sm font-bold text-blue-700">{item.sku}</td>
                        <td className="px-5 py-4 text-sm font-semibold">{item.productName}</td>
                        <td className="px-5 py-4 text-lg font-extrabold">{item.onHand}</td>
                        <td className="px-5 py-4 text-sm font-semibold text-amber-700">{item.reserved}</td>
                        <td className="px-5 py-4 text-sm font-semibold text-emerald-700">{item.available}</td>
                        <td className="px-5 py-4 text-sm font-semibold">{item.lowStockThreshold}</td>
                        <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${status.style}`}>{status.label}</span></td>
                        <td className="px-5 py-4"><div className="flex justify-end gap-2"><button type="button" onClick={() => setDetailTarget(item)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Eye className="h-4 w-4" />Chi tiết</button>{canManage && <button type="button" onClick={() => openAdjust(item)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-200 px-3 text-xs font-bold text-blue-700 hover:bg-blue-50"><SlidersHorizontal className="h-4 w-4" />Điều chỉnh</button>}<button type="button" onClick={() => openThreshold(item)} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Ngưỡng</button></div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {loaded && totalCount > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">Trang {pageNumber} / {Math.max(1, totalPages)} · {totalCount} biến thể</p>
              <div className="flex gap-2">
                <button type="button" disabled={pageNumber <= 1} onClick={() => setPageNumber((page) => page - 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="h-4 w-4" />Trước</button>
                <button type="button" disabled={pageNumber >= Math.max(1, totalPages)} onClick={() => setPageNumber((page) => page + 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">Sau<ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
          )}
        </section>
      </div>

      {detailTarget && (
        <InventoryDetailDialog
          detailTarget={detailTarget}
          setDetailTarget={setDetailTarget}
          detail={detail}
          detailLoading={detailLoading}
          detailError={detailError}
        />
      )}

      {canManage && adjustTarget && (
        <InventoryAdjustDialog
          adjustTarget={adjustTarget}
          setAdjustTarget={setAdjustTarget}
          submitAdjust={submitAdjust}
          adjustQuantity={adjustQuantity}
          setAdjustQuantity={setAdjustQuantity}
          adjustReason={adjustReason}
          setAdjustReason={setAdjustReason}
          formError={formError}
          working={working}
        />
      )}

      {thresholdTarget && (
        <InventoryThresholdDialog
          thresholdTarget={thresholdTarget}
          setThresholdTarget={setThresholdTarget}
          submitThreshold={submitThreshold}
          threshold={threshold}
          setThreshold={setThreshold}
          formError={formError}
          working={working}
        />
      )}
    </main>
  );
}
