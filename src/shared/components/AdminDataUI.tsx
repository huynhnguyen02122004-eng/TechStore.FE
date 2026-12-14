import { useEffect, useId, useRef, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, LoaderCircle, Search, X } from 'lucide-react';
import { apiError } from './adminDataUtils';

export const fieldClass = 'w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500';
export const primaryClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50';
export const secondaryClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50';
export const dangerClass = `${primaryClass} !bg-red-600 hover:!bg-red-700`;
export const successClass = `${primaryClass} !bg-emerald-700 hover:!bg-emerald-800`;
export const panelClass = 'rounded-2xl border border-slate-200 bg-white shadow-sm';

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="flex-1">{apiError(error)}</span>{retry && <button type="button" className="font-semibold underline underline-offset-4" onClick={retry}>Thử lại</button>}</div>;
}

export function LoadingState() {
  return <div role="status" className="flex items-center justify-center gap-3 p-14 text-sm text-slate-600"><LoaderCircle className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />Đang tải dữ liệu…</div>;
}

export function EmptyState({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="px-6 py-14 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Search className="h-6 w-6" aria-hidden="true" /></span><h3 className="mt-4 font-bold text-slate-900">{title}</h3><p className="mx-auto mb-5 mt-2 max-w-md text-sm leading-6 text-slate-600">{description}</p>{children}</div>;
}

export function Notice({ message, error = false, onClose }: { message: string; error?: boolean; onClose: () => void }) {
  const Icon = error ? AlertCircle : CheckCircle2;
  return <div role={error ? 'alert' : 'status'} className={`fixed bottom-5 right-5 z-[100] flex max-w-[calc(100vw_-_40px)] items-start gap-3 rounded-2xl border p-4 shadow-xl sm:max-w-lg ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-900'}`}><Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><p className="text-sm leading-6">{message}</p><button type="button" onClick={onClose} aria-label="Đóng thông báo" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-black/5"><X className="h-4 w-4" /></button></div>;
}

export function AdminModal({ title, description, busy = false, onClose, children }: { title: string; description?: string; busy?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = 'hidden';
    return () => { dialog?.close(); document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  return <dialog ref={ref} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }} className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50"><div className="flex items-start justify-between gap-4 border-b border-slate-100 p-6"><div><h2 id={titleId} className="text-xl font-bold">{title}</h2>{description && <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>}</div><button type="button" disabled={busy} onClick={onClose} aria-label="Đóng hộp thoại" className={`${secondaryClass} !h-11 !w-11 shrink-0 !p-0`}><X className="h-5 w-5" /></button></div><div className="p-6">{children}</div></dialog>;
}

export function Pagination({ page, size, total, pages, busy, onPage, onSize }: { page: number; size: number; total: number; pages: number; busy?: boolean; onPage: (page: number) => void; onSize: (size: number) => void }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-600"><div className="flex flex-wrap items-center gap-4"><span>{total.toLocaleString('vi-VN')} kết quả</span><label className="flex items-center gap-2">Mỗi trang<select className="rounded-lg border border-slate-200 bg-white p-2" value={size} onChange={(event) => onSize(Number(event.target.value))}>{[10, 20, 50].map((value) => <option key={value}>{value}</option>)}</select></label></div><div className="flex items-center gap-3"><span>Trang {page} / {Math.max(1, pages)}</span><button type="button" disabled={busy || page <= 1} onClick={() => onPage(page - 1)} aria-label="Trang trước" className={`${secondaryClass} !px-3`}><ChevronLeft className="h-4 w-4" /></button><button type="button" disabled={busy || page >= pages} onClick={() => onPage(page + 1)} aria-label="Trang sau" className={`${secondaryClass} !px-3`}><ChevronRight className="h-4 w-4" /></button></div></div>;
}
