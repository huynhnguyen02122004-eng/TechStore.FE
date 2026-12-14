import { PAGE_SIZE, getError, formatDate } from './inventoryHelpers';
import { transactionLabel, transactionStyle, reservationStatusLabel, reservationStatusStyle, signedQuantity, toDateTimeOffset } from "./inventoryTransactionHelpers";
import { Pager } from './components/Pager';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { getCurrentAccessToken } from '../../../shared/auth/authSession';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ClipboardList, Search, ShieldCheck } from "lucide-react";
import { inventoryService } from '../../../shared/api/endpoints/inventoryApi';
import type {
  InventoryReservation,
  InventoryReservationQuery,
  InventoryTransaction,
  InventoryTransactionQuery,
} from '../../../shared/api/dto/inventory.dto';

export function InventoryTransactionPage() {
  const token = getCurrentAccessToken() || '';
  const [tab, setTab] = useState<'transactions' | 'reservations'>('transactions');
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [reservations, setReservations] = useState<InventoryReservation[]>([]);
  const [transactionPage, setTransactionPage] = useState(1);
  const [reservationPage, setReservationPage] = useState(1);
  const [transactionTotalPages, setTransactionTotalPages] = useState(1);
  const [reservationTotalPages, setReservationTotalPages] = useState(1);
  const [transactionTotalCount, setTransactionTotalCount] = useState(0);
  const [reservationTotalCount, setReservationTotalCount] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  const [transactionDraft, setTransactionDraft] = useState({ variantId: '', type: '', fromDate: '', toDate: '', orderId: '' });
  const [transactionFilters, setTransactionFilters] = useState<InventoryTransactionQuery>({});
  const [reservationDraft, setReservationDraft] = useState({ orderId: '', variantId: '', status: '' });
  const [reservationFilters, setReservationFilters] = useState<InventoryReservationQuery>({});

  useEffect(() => {
    let active = true;
    setLoaded(false);
    setError(null);
    const request = tab === 'transactions'
      ? retryWithRefreshedSession(token, (validToken) => inventoryService.getTransactions(validToken, {
          ...transactionFilters,
          pageNumber: transactionPage,
          pageSize: PAGE_SIZE,
          fromDate: toDateTimeOffset(transactionFilters.fromDate ?? ''),
          toDate: toDateTimeOffset(transactionFilters.toDate ?? ''),
        }))
      : retryWithRefreshedSession(token, (validToken) => inventoryService.getReservations(validToken, {
          ...reservationFilters,
          pageNumber: reservationPage,
          pageSize: PAGE_SIZE,
        }));

    request
      .then((result) => {
        if (!active) return;
        if (tab === 'transactions') {
          setTransactions(result.items as InventoryTransaction[]);
          setTransactionTotalPages(result.totalPages);
          setTransactionTotalCount(result.totalCount);
        } else {
          setReservations(result.items as InventoryReservation[]);
          setReservationTotalPages(result.totalPages);
          setReservationTotalCount(result.totalCount);
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(getError(requestError));
        if (tab === 'transactions') {
          setTransactions([]);
          setTransactionTotalPages(1);
          setTransactionTotalCount(0);
        } else {
          setReservations([]);
          setReservationTotalPages(1);
          setReservationTotalCount(0);
        }
      })
      .finally(() => { if (active) setLoaded(true); });

    return () => { active = false; };
  }, [token, tab, reload, transactionPage, reservationPage, transactionFilters, reservationFilters]);

  const applyTransactionFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTransactionPage(1);
    setTransactionFilters({
      variantId: transactionDraft.variantId.trim() || undefined,
      type: transactionDraft.type ? Number(transactionDraft.type) : undefined,
      fromDate: transactionDraft.fromDate || undefined,
      toDate: transactionDraft.toDate || undefined,
      orderId: transactionDraft.orderId.trim() || undefined,
    });
  };

  const resetTransactionFilters = () => {
    setTransactionDraft({ variantId: '', type: '', fromDate: '', toDate: '', orderId: '' });
    setTransactionFilters({});
    setTransactionPage(1);
  };

  const applyReservationFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setReservationPage(1);
    setReservationFilters({
      orderId: reservationDraft.orderId.trim() || undefined,
      variantId: reservationDraft.variantId.trim() || undefined,
      status: reservationDraft.status.trim() || undefined,
    });
  };

  const resetReservationFilters = () => {
    setReservationDraft({ orderId: '', variantId: '', status: '' });
    setReservationFilters({});
    setReservationPage(1);
  };

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-6 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Quản trị kho hàng</p>
            <h1 className="mt-1 text-2xl font-extrabold">Biến động kho & giữ hàng</h1>
            <p className="mt-1 text-sm text-slate-500">Tra cứu sổ biến động và các lượt giữ hàng theo đơn.</p>
          </div>
          <button type="button" onClick={() => setReload((value) => value + 1)} className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700">Tải lại</button>
        </div>
        {error && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4" /><span>{error}</span></div>}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              <button type="button" onClick={() => setTab('transactions')} className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold ${tab === 'transactions' ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600'}`}><ClipboardList className="h-4 w-4" />Lịch sử biến động</button>
              <button type="button" onClick={() => setTab('reservations')} className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold ${tab === 'reservations' ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600'}`}><ShieldCheck className="h-4 w-4" />Giữ hàng</button>
            </div>
          </div>

          {tab === 'transactions' ? (
            <>
              <form onSubmit={applyTransactionFilters} className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-xs font-semibold text-slate-600">Mã biến thể<input value={transactionDraft.variantId} onChange={(event) => setTransactionDraft((current) => ({ ...current, variantId: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal" /></label>
                <label className="text-xs font-semibold text-slate-600">Loại biến động<select value={transactionDraft.type} onChange={(event) => setTransactionDraft((current) => ({ ...current, type: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal"><option value="">Tất cả</option><option value="1">Nhập kho</option><option value="2">Đặt hàng</option><option value="3">Giải phóng đặt hàng</option><option value="4">Bán hàng</option><option value="5">Trả hàng</option><option value="6">Điều chỉnh</option></select></label>
                <label className="text-xs font-semibold text-slate-600">Từ ngày<input type="datetime-local" value={transactionDraft.fromDate} onChange={(event) => setTransactionDraft((current) => ({ ...current, fromDate: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal" /></label>
                <label className="text-xs font-semibold text-slate-600">Đến ngày<input type="datetime-local" value={transactionDraft.toDate} onChange={(event) => setTransactionDraft((current) => ({ ...current, toDate: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal" /></label>
                <label className="text-xs font-semibold text-slate-600">Mã đơn hàng<input value={transactionDraft.orderId} onChange={(event) => setTransactionDraft((current) => ({ ...current, orderId: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal" /></label>
                <div className="flex items-end gap-2"><button type="submit" className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white"><Search className="h-4 w-4" />Lọc</button><button type="button" onClick={resetTransactionFilters} className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-600">Xóa lọc</button></div>
              </form>
              {!loaded ? (
                <div className="space-y-3 p-5">{[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
              ) : transactions.length === 0 ? (
                <div className="px-5 py-14 text-center"><ClipboardList className="mx-auto h-10 w-10 text-slate-400" /><h3 className="mt-3 font-semibold">Không có lịch sử biến động</h3></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1150px] border-collapse text-left">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500"><tr><th className="px-5 py-3">Mã giao dịch</th><th className="px-5 py-3">Sản phẩm / SKU</th><th className="px-5 py-3">Loại</th><th className="px-5 py-3">Thay đổi tồn thực tế</th><th className="px-5 py-3">Thay đổi lượng đang giữ</th><th className="px-5 py-3">Tham chiếu</th><th className="px-5 py-3">Lý do</th><th className="px-5 py-3">Thời gian</th><th className="px-5 py-3">Người thực hiện</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {transactions.map((item) => (
                        <tr key={item.id} className="hover:bg-blue-50/40">
                          <td className="px-5 py-4 text-xs font-semibold text-blue-700">#{item.id}</td>
                          <td className="px-5 py-4"><p className="text-sm font-semibold">{item.productName}</p><p className="mt-0.5 font-mono text-[11px] text-slate-400">{item.sku}</p></td>
                          <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${transactionStyle(item.type)}`}>{transactionLabel(item.type)}</span></td>
                          <td className={`px-5 py-4 text-sm font-bold ${item.onHandDelta > 0 ? 'text-emerald-700' : item.onHandDelta < 0 ? 'text-red-700' : 'text-slate-500'}`}>{signedQuantity(item.onHandDelta)}</td>
                          <td className={`px-5 py-4 text-sm font-bold ${item.reservedDelta > 0 ? 'text-amber-700' : item.reservedDelta < 0 ? 'text-blue-700' : 'text-slate-500'}`}>{signedQuantity(item.reservedDelta)}</td>
                          <td className="px-5 py-4 text-xs text-slate-600">
                            {item.orderId && <p className="break-all">Đơn: <Link to={`/admin/orders/${encodeURIComponent(item.orderId)}`} className="font-semibold text-blue-700 hover:underline">{item.orderId}</Link></p>}
                            {item.goodsReceiptId && <p className="mt-1 break-all">Phiếu nhập: {item.goodsReceiptId}</p>}
                            {!item.orderId && !item.goodsReceiptId && '—'}
                          </td>
                          <td className="max-w-xs whitespace-pre-wrap px-5 py-4 text-sm text-slate-600">{item.note || '—'}</td>
                          <td className="px-5 py-4 text-sm text-slate-600">{formatDate(item.createdAt)}</td>
                          <td className="px-5 py-4 text-xs text-slate-600">{item.createdByUserId ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {loaded && <Pager pageNumber={transactionPage} totalPages={transactionTotalPages} totalCount={transactionTotalCount} onChange={setTransactionPage} />}
            </>
          ) : (
            <>
              <form onSubmit={applyReservationFilters} className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="text-xs font-semibold text-slate-600">Mã đơn hàng<input value={reservationDraft.orderId} onChange={(event) => setReservationDraft((current) => ({ ...current, orderId: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal" /></label>
                <label className="text-xs font-semibold text-slate-600">Mã biến thể<input value={reservationDraft.variantId} onChange={(event) => setReservationDraft((current) => ({ ...current, variantId: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal" /></label>
                <label className="text-xs font-semibold text-slate-600">Trạng thái (API)<input value={reservationDraft.status} onChange={(event) => setReservationDraft((current) => ({ ...current, status: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal" /></label>
                <div className="flex items-end gap-2"><button type="submit" className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white"><Search className="h-4 w-4" />Lọc</button><button type="button" onClick={resetReservationFilters} className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-600">Xóa lọc</button></div>
              </form>
              {!loaded ? (
                <div className="space-y-3 p-5">{[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
              ) : reservations.length === 0 ? (
                <div className="px-5 py-14 text-center"><ShieldCheck className="mx-auto h-10 w-10 text-slate-400" /><h3 className="mt-3 font-semibold">Không có thông tin giữ hàng</h3></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1100px] border-collapse text-left">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500"><tr><th className="px-5 py-3">Mã giữ hàng</th><th className="px-5 py-3">Đơn hàng</th><th className="px-5 py-3">Sản phẩm / SKU</th><th className="px-5 py-3">Mã biến thể</th><th className="px-5 py-3">Mã dòng đơn hàng</th><th className="px-5 py-3">Số lượng</th><th className="px-5 py-3">Trạng thái</th><th className="px-5 py-3">Tạo lúc</th><th className="px-5 py-3">Hết hạn</th><th className="px-5 py-3">Cập nhật</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {reservations.map((item) => (
                        <tr key={item.id} className="hover:bg-blue-50/40">
                          <td className="px-5 py-4 text-xs font-semibold text-blue-700">#{item.id}</td>
                          <td className="px-5 py-4 break-all text-xs"><Link to={`/admin/orders/${encodeURIComponent(item.orderId)}`} className="font-semibold text-blue-700 hover:underline">{item.orderId}</Link></td>
                          <td className="px-5 py-4"><p className="text-sm font-semibold">{item.productName}</p><p className="mt-0.5 font-mono text-[11px] text-slate-400">{item.sku}</p></td>
                          <td className="px-5 py-4 break-all text-xs">{item.variantId}</td>
                          <td className="px-5 py-4 break-all text-xs">{item.orderItemId}</td>
                          <td className="px-5 py-4 text-sm font-extrabold">{item.quantity}</td>
                          <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${reservationStatusStyle(item.status)}`}>{reservationStatusLabel(item.status)}</span></td>
                          <td className="px-5 py-4 text-sm text-slate-600">{formatDate(item.createdAt)}</td>
                          <td className="px-5 py-4 text-sm text-slate-600">{formatDate(item.expiresAt)}</td>
                          <td className="px-5 py-4 text-sm text-slate-600">{formatDate(item.updatedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {loaded && <Pager pageNumber={reservationPage} totalPages={reservationTotalPages} totalCount={reservationTotalCount} onChange={setReservationPage} />}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
