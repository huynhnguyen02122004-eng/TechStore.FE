import type { FormEvent } from 'react';
import { X } from "lucide-react";
import type { UserStatus } from "../../../../shared/api/dto/users.dto";
import type { Dispatch, SetStateAction } from 'react';
import { statusOptions, inputClass, buttonClass, type StatusTarget } from "../userHelpers";

interface Props {
  statusTarget: StatusTarget;
  setStatusTarget: Dispatch<SetStateAction<StatusTarget | null>>;
  savingStatus: boolean;
  saveStatus: (event: FormEvent<HTMLFormElement>) => void;
  statusReason: string;
  setStatusReason: (value: string) => void;
  statusError: string | null;
}

export function UserStatusDialog({
  statusTarget,
  setStatusTarget,
  savingStatus,
  saveStatus,
  statusReason,
  setStatusReason,
  statusError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingStatus) setStatusTarget(null); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="user-status-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4"><div><h2 id="user-status-title" className="text-lg font-bold text-slate-950">Đổi trạng thái tài khoản</h2><p className="mt-1 text-sm text-slate-500">{statusTarget.user.fullName} · {statusTarget.user.email}</p></div><button type="button" disabled={savingStatus} onClick={() => setStatusTarget(null)} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button></div>
        <form onSubmit={saveStatus} className="mt-5 space-y-4"><label className="block text-sm font-semibold text-slate-700">Trạng thái mới<select required value={statusTarget.status} onChange={(event) => setStatusTarget((current) => current ? { ...current, status: Number(event.target.value) as UserStatus } : current)} className={inputClass}>{statusOptions.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label><label className="block text-sm font-semibold text-slate-700">Lý do <span className="font-normal text-slate-500">(bắt buộc, tối đa 500 ký tự)</span><textarea required minLength={1} maxLength={500} rows={4} value={statusReason} onChange={(event) => setStatusReason(event.target.value)} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="Nhập lý do thay đổi trạng thái" /></label><div className="flex justify-end text-xs text-slate-400">{statusReason.length}/500</div>{statusError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{statusError}</p>}<div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={savingStatus} onClick={() => setStatusTarget(null)} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Hủy</button><button type="submit" disabled={savingStatus || !statusReason.trim()} className={buttonClass}>{savingStatus && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{savingStatus ? 'Đang lưu...' : 'Lưu trạng thái'}</button></div></form>
      </section>
    </div>
  );
}
