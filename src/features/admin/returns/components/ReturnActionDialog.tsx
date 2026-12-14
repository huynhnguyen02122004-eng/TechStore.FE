import { useRef, useState, type FormEvent } from 'react';
import type { ReturnDetailResponse } from "../../../../shared/api/dto/returns.dto";
import { AdminModal, dangerClass, ErrorState, fieldClass, Notice, primaryClass, secondaryClass, successClass } from "../../../../shared/components/AdminDataUI";
import { returnConditions, validCondition, validQuantity, type ReturnAction } from "../../../returns";
import { actionInfo, type ActionSubmission } from '../returnActionPresentation';

type InspectionDraft = { condition: string; restockQuantity: string; note: string };

export function ActionDialog({ type, detail, busy, error, notice, onDismissNotice, onClose, onSubmit }: {
  type: ReturnAction; detail: ReturnDetailResponse; busy: boolean; error: unknown; notice: string | null;
  onDismissNotice: () => void; onClose: () => void; onSubmit: (submission: ActionSubmission) => void;
}) {
  const [rejectionReason, setRejectionReason] = useState('');
  const [drafts, setDrafts] = useState<Record<string, InspectionDraft>>(() => Object.fromEntries(detail.items.map((item) => [item.id, { condition: item.condition, restockQuantity: '0', note: item.note ?? '' }])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const errorRef = useRef<HTMLDivElement>(null);
  const info = actionInfo[type];
  const update = (id: string, patch: Partial<InspectionDraft>) => setDrafts((current) => ({ ...current, [id]: { ...current[id]!, ...patch } }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (type !== 'receive') { onSubmit({ type, rejectionReason: rejectionReason.trim() }); return; }
    const nextErrors: Record<string, string> = {};
    for (const item of detail.items) {
      const draft = drafts[item.id]!;
      if (!validCondition(draft.condition)) nextErrors[`condition-${item.id}`] = 'Tình trạng thực tế phải có từ 1 đến 50 ký tự.';
      if (draft.restockQuantity.trim() === '' || !validQuantity(Number(draft.restockQuantity), 0, item.quantity)) nextErrors[`quantity-${item.id}`] = `Số lượng nhập kho phải là số nguyên từ 0 đến ${item.quantity}.`;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { requestAnimationFrame(() => errorRef.current?.focus()); return; }
    onSubmit({ type, receive: { items: detail.items.map((item) => ({ returnItemId: item.id, condition: drafts[item.id]!.condition.trim(), restockQuantity: Number(drafts[item.id]!.restockQuantity), note: drafts[item.id]!.note.trim() || null })) } });
  }

  return <AdminModal title={info.label} description={info.description} busy={busy} onClose={onClose}><form onSubmit={submit} noValidate className="space-y-5">
    <p className="rounded-xl bg-slate-50 p-3 text-sm font-semibold">Đơn hàng #{detail.orderCode} · {detail.items.length} dòng sản phẩm</p>
    {Object.keys(errors).length > 0 && <div ref={errorRef} role="alert" tabIndex={-1} className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p className="font-bold">Vui lòng kiểm tra thông tin kiểm kho:</p><ul className="mt-2 list-inside list-disc space-y-1">{Object.entries(errors).map(([key, message]) => <li key={key}><a href={`#receive-${key}`} className="underline">{message}</a></li>)}</ul></div>}
    <fieldset disabled={busy} className="min-w-0 space-y-4">
      {type === 'reject' && <label className="block text-sm font-semibold">Lý do từ chối <span className="font-normal text-slate-500">(không bắt buộc)</span><textarea rows={4} value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} className={`${fieldClass} mt-2 resize-y`} placeholder="Giải thích lý do từ chối cho khách hàng…" /></label>}
      {type === 'receive' && <>
        <datalist id="return-inspection-conditions">{Object.entries(returnConditions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</datalist>
        {detail.items.map((item, index) => <section key={item.id} className="rounded-xl border border-slate-200 p-4"><h3 className="break-words text-sm font-bold">{index + 1}. {item.productName}</h3><p className="mt-1 break-words text-xs text-slate-600">{item.variantName}</p><p className="mt-1 break-all font-mono text-xs text-slate-500">SKU: {item.sku}</p><p className="mt-2 text-sm">Số lượng khách trả: <strong>{item.quantity}</strong></p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2"><div><label htmlFor={`receive-condition-${item.id}`} className="text-sm font-semibold">Tình trạng thực tế *</label><input id={`receive-condition-${item.id}`} list="return-inspection-conditions" required maxLength={50} value={drafts[item.id]!.condition} onChange={(event) => update(item.id, { condition: event.target.value })} aria-invalid={Boolean(errors[`condition-${item.id}`])} aria-describedby={errors[`condition-${item.id}`] ? `receive-error-condition-${item.id}` : undefined} className={`${fieldClass} mt-2`} />{errors[`condition-${item.id}`] && <p id={`receive-error-condition-${item.id}`} className="mt-1 text-xs text-red-700">{errors[`condition-${item.id}`]}</p>}</div>
          <div><label htmlFor={`receive-quantity-${item.id}`} className="text-sm font-semibold">Số lượng nhập lại kho *</label><input id={`receive-quantity-${item.id}`} type="number" required min={0} max={item.quantity} step={1} value={drafts[item.id]!.restockQuantity} onChange={(event) => update(item.id, { restockQuantity: event.target.value })} aria-invalid={Boolean(errors[`quantity-${item.id}`])} aria-describedby={errors[`quantity-${item.id}`] ? `receive-error-quantity-${item.id}` : undefined} className={`${fieldClass} mt-2`} />{errors[`quantity-${item.id}`] && <p id={`receive-error-quantity-${item.id}`} className="mt-1 text-xs text-red-700">{errors[`quantity-${item.id}`]}</p>}</div>
          <label className="text-sm font-semibold sm:col-span-2">Ghi chú kiểm tra<textarea rows={2} value={drafts[item.id]!.note} onChange={(event) => update(item.id, { note: event.target.value })} className={`${fieldClass} mt-2 resize-y`} placeholder="Kết quả kiểm tra hoặc lý do không nhập kho…" /></label></div>
        </section>)}
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">Xác nhận sẽ ghi nhận kết quả kiểm tra và nhập lại kho theo số lượng đã nhập. Hãy kiểm tra kỹ trước khi gửi.</p>
      </>}
    </fieldset>
    {Boolean(error) && <ErrorState error={error} />}
    <div className="flex flex-wrap justify-end gap-3"><button type="button" disabled={busy} className={secondaryClass} onClick={onClose}>Quay lại</button><button type="submit" disabled={busy} className={type === 'reject' ? dangerClass : type === 'receive' || type === 'complete' ? successClass : primaryClass}>{busy ? 'Đang xử lý…' : type === 'receive' ? 'Xác nhận nhận hàng & nhập kho' : info.label}</button></div>
    {notice && <Notice error message={notice} onClose={onDismissNotice} />}
  </form></AdminModal>;
}
