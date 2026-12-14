import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Package, Send } from 'lucide-react';
import { useAuthenticatedRequest } from "../../../../shared/auth/useAuthenticatedRequest";
import { returnsApi } from "../../../../shared/api/endpoints/returnsApi";
import type { OrderDetailsResponse } from "../../../../shared/api/dto/checkout.dto";
import type { CreateReturnRequest } from "../../../../shared/api/dto/returns.dto";
import { ErrorState, fieldClass, Notice, panelClass, primaryClass, secondaryClass } from "../../../../shared/components/AdminDataUI";
import { apiError } from "../../../../shared/components/adminDataUtils";
import { canRequestReturn, returnConditions, returnMoney, validCondition, validQuantity } from "../../../returns";

type ItemDraft = { selected: boolean; quantity: string; condition: string; note: string };

export function ReturnForm({ order }: { order: OrderDetailsResponse }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const { request, accountId, isCurrentSession } = useAuthenticatedRequest();
  const [reason, setReason] = useState('');
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const submitting = useRef(false);
  const items = order.items ?? [];
  const draftFor = (id: string): ItemDraft => drafts[id] ?? { selected: false, quantity: '1', condition: '', note: '' };
  const update = (id: string, patch: Partial<ItemDraft>) => setDrafts((current) => ({ ...current, [id]: { ...draftFor(id), ...patch } }));
  const selectedItems = items.filter((item) => item.id && drafts[item.id]?.selected);
  const create = useMutation({
    mutationFn: (body: CreateReturnRequest) => request((token) => returnsApi.create(token, body)),
    onSuccess: (detail) => { if (!isCurrentSession()) return;
      client.setQueryData(['return', accountId, detail.id], detail);
      void client.invalidateQueries({ queryKey: ['returns'] });
      navigate(`/profile/returns/${detail.id}`, { replace: true });
    },
    onError: (error) => setNotice(apiError(error)),
    onSettled: () => { submitting.current = false; },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const nextErrors: Record<string, string> = {};
    if (!reason.trim()) nextErrors.reason = 'Vui lòng nhập lý do trả hàng.';
    if (!selectedItems.length) nextErrors.products = 'Vui lòng chọn ít nhất một sản phẩm muốn trả.';
    for (const item of selectedItems) {
      const draft = draftFor(item.id!);
      if (!validQuantity(Number(draft.quantity), 1, item.quantity ?? 0)) nextErrors[`quantity-${item.id}`] = `Số lượng trả phải là số nguyên từ 1 đến ${item.quantity ?? 0}.`;
      if (!validCondition(draft.condition)) nextErrors[`condition-${item.id}`] = 'Vui lòng chọn tình trạng sản phẩm.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { requestAnimationFrame(() => errorRef.current?.focus()); return; }
    if (!canRequestReturn(order.status)) { setNotice('Chỉ có thể yêu cầu trả hàng cho đơn đã giao hoặc hoàn tất.'); return; }
    submitting.current = true;
    setNotice(null);
    create.mutate({ orderId: order.id, reason: reason.trim(), items: selectedItems.map((item) => {
      const draft = draftFor(item.id!);
      return { orderItemId: item.id!, quantity: Number(draft.quantity), condition: draft.condition.trim(), note: draft.note.trim() || null };
    }) });
  }

  return <form onSubmit={submit} noValidate className="space-y-6">
    {Object.keys(errors).length > 0 && <div ref={errorRef} tabIndex={-1} role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p className="font-bold">Vui lòng kiểm tra thông tin:</p><ul className="mt-2 list-inside list-disc space-y-1">{Object.entries(errors).map(([key, message]) => <li key={key}><a href={`#return-${key}`} className="underline">{message}</a></li>)}</ul></div>}
    <fieldset disabled={create.isPending} className="min-w-0 space-y-6">
      <section className={`${panelClass} overflow-hidden`}><div id="return-products" tabIndex={-1} className="border-b border-slate-100 p-5"><h2 className="font-bold">1. Chọn sản phẩm muốn trả</h2><p className="mt-1 text-sm leading-6 text-slate-600">Chỉ chọn các sản phẩm cần trả và khai báo tình trạng từng món.</p></div>
        <div className="divide-y divide-slate-100">{items.map((item, index) => {
          const id = item.id ?? `unavailable-${index}`;
          const draft = draftFor(id);
          const selectable = Boolean(item.id && Number.isInteger(item.quantity) && item.quantity! > 0);
          return <article key={id} className={`p-5 ${draft.selected ? 'bg-blue-50/30' : ''}`}>
            <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={draft.selected} disabled={!selectable} onChange={(event) => update(id, { selected: event.target.checked })} className="mt-1 h-5 w-5 shrink-0 accent-blue-600" /><span className="flex min-w-0 flex-1 items-start gap-3"><span className="hidden rounded-xl bg-slate-100 p-3 text-slate-500 sm:block"><Package className="h-6 w-6" aria-hidden="true" /></span><span className="min-w-0"><span className="block break-words font-semibold">{item.productNameSnapshot || item.productName || item.name || 'Sản phẩm'}</span><span className="mt-1 block break-words text-sm text-slate-600">{item.variantNameSnapshot || item.variantName}</span><span className="mt-1 block break-all text-xs text-slate-500">SKU: {item.skuSnapshot || item.sku || '—'} · Đã mua: {item.quantity ?? '—'}</span>{item.unitPrice !== undefined && <span className="mt-2 block text-sm font-semibold">{returnMoney(item.unitPrice)}</span>}</span></span></label>
            {!selectable && <p className="mt-2 text-sm text-amber-800">Sản phẩm thiếu mã dòng đơn hàng hoặc số lượng hợp lệ. Vui lòng liên hệ cửa hàng để được hỗ trợ.</p>}
            {draft.selected && <div className="mt-5 grid gap-4 sm:grid-cols-[150px_minmax(0,1fr)]"><div><label htmlFor={`return-quantity-${id}`} className="text-sm font-semibold">Số lượng trả</label><input id={`return-quantity-${id}`} type="number" min={1} max={item.quantity} step={1} required value={draft.quantity} onChange={(event) => update(id, { quantity: event.target.value })} aria-invalid={Boolean(errors[`quantity-${id}`])} aria-describedby={errors[`quantity-${id}`] ? `error-quantity-${id}` : undefined} className={`${fieldClass} mt-2`} />{errors[`quantity-${id}`] && <p id={`error-quantity-${id}`} className="mt-1 text-xs text-red-700">{errors[`quantity-${id}`]}</p>}</div>
              <div><label htmlFor={`return-condition-${id}`} className="text-sm font-semibold">Tình trạng sản phẩm</label><select id={`return-condition-${id}`} required value={draft.condition} onChange={(event) => update(id, { condition: event.target.value })} aria-invalid={Boolean(errors[`condition-${id}`])} aria-describedby={errors[`condition-${id}`] ? `error-condition-${id}` : undefined} className={`${fieldClass} mt-2`}><option value="">Chọn tình trạng</option>{Object.entries(returnConditions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{errors[`condition-${id}`] && <p id={`error-condition-${id}`} className="mt-1 text-xs text-red-700">{errors[`condition-${id}`]}</p>}</div>
              <label className="text-sm font-semibold sm:col-span-2">Ghi chú sản phẩm <span className="font-normal text-slate-500">(không bắt buộc)</span><textarea rows={2} value={draft.note} onChange={(event) => update(id, { note: event.target.value })} placeholder="Mô tả tình trạng hoặc lỗi của sản phẩm…" className={`${fieldClass} mt-2 resize-y`} /></label>
            </div>}
          </article>;
        })}</div>
      </section>
      <section className={`${panelClass} p-5`}><label htmlFor="return-reason" className="font-bold">2. Lý do trả hàng <span className="text-red-600">*</span></label><p className="mt-1 text-sm text-slate-600">Mô tả lý do để cửa hàng có thể xem xét và hỗ trợ bạn.</p><textarea id="return-reason" rows={4} required value={reason} onChange={(event) => setReason(event.target.value)} aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'error-reason' : undefined} className={`${fieldClass} mt-4 resize-y`} placeholder="Ví dụ: Màn hình xuất hiện sọc xanh sau 2 ngày sử dụng…" />{errors.reason && <p id="error-reason" className="mt-2 text-sm text-red-700">{errors.reason}</p>}</section>
    </fieldset>
    {create.isError && <ErrorState error={create.error} />}
    <div className={`${panelClass} flex flex-wrap items-center justify-between gap-4 p-5`}><p className="text-sm text-slate-600">Đã chọn <strong className="text-slate-900">{selectedItems.length}</strong> dòng sản phẩm</p><div className="flex flex-wrap gap-3"><button type="button" disabled={create.isPending} className={secondaryClass} onClick={() => navigate(`/orders/${order.id}`)}>Quay lại</button><button type="submit" disabled={create.isPending} className={primaryClass}><Send className="h-4 w-4" aria-hidden="true" />{create.isPending ? 'Đang gửi yêu cầu…' : 'Gửi yêu cầu trả hàng'}</button></div></div>
    {notice && <Notice error message={notice} onClose={() => setNotice(null)} />}
  </form>;
}
