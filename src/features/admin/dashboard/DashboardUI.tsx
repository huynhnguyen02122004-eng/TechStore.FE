import { useId, useState, type ReactNode } from 'react';
import { AlertCircle, CalendarDays, ChartNoAxesCombined, ChevronDown, RefreshCw } from 'lucide-react';
import type { UseQueryResult } from '@tanstack/react-query';
import { apiError } from '../../../shared/components/adminDataUtils';
import { rangeLabel, validRange, type DateRange } from './dashboardUtils';

export function DateRangeForm({ value, onChange, onReset }: { value: DateRange; onChange: (range: DateRange) => void; onReset?: () => void }) {
  const [draft, setDraft] = useState(value);
  const id = useId();
  const valid = validRange(draft);
  return <form className="dash-date-form" onSubmit={(event) => { event.preventDefault(); if (valid) onChange(draft); }}>
    <label>Từ ngày<input type="date" required value={draft.from} max={draft.to || undefined} aria-describedby={!valid ? id : undefined} onChange={(event) => setDraft({ ...draft, from: event.target.value })} /></label>
    <label>Đến ngày<input type="date" required value={draft.to} min={draft.from || undefined} aria-describedby={!valid ? id : undefined} onChange={(event) => setDraft({ ...draft, to: event.target.value })} /></label>
    <button type="submit" className="dash-button dash-button-primary" disabled={!valid}>Áp dụng</button>
    {onReset && <button type="button" className="dash-button" onClick={onReset}>Theo bộ lọc chung</button>}
    {!valid && <p id={id} role="alert" className="dash-date-error">Chọn đủ hai ngày, ngày bắt đầu không được sau ngày kết thúc.</p>}
  </form>;
}

export function WidgetDateFilter({ value, globalRange, onChange, label }: { value: DateRange; globalRange: DateRange; onChange: (range: DateRange) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const custom = value.from !== globalRange.from || value.to !== globalRange.to;
  return <div className="dash-widget-date">
    <button type="button" className={`dash-date-trigger ${custom ? 'is-custom' : ''}`} aria-expanded={open} aria-controls={id} aria-label={`Lọc thời gian ${label}`} onClick={() => setOpen(!open)}>
      <CalendarDays size={14} aria-hidden="true" /><span>{rangeLabel(value)}</span><ChevronDown size={14} aria-hidden="true" />
    </button>
    {open && <div id={id} className="dash-widget-date-panel">
      <DateRangeForm key={`${value.from}:${value.to}`} value={value} onChange={(next) => { onChange(next); setOpen(false); }} onReset={() => { onChange(globalRange); setOpen(false); }} />
    </div>}
  </div>;
}

export function Panel({ title, description, icon, controls, children, className = '' }: { title: string; description: string; icon: ReactNode; controls?: ReactNode; children: ReactNode; className?: string }) {
  const id = useId();
  return <section className={`dash-panel ${className}`} aria-labelledby={id}>
    <div className="dash-panel-heading"><div className="dash-panel-title"><span className="dash-panel-icon" aria-hidden="true">{icon}</span><div><h2 id={id}>{title}</h2><p>{description}</p></div></div>{controls}</div>
    {children}
  </section>;
}

export function QueryContent<T>({ query, children }: { query: UseQueryResult<T, Error>; children: (data: T) => ReactNode }) {
  if (query.isPending) return <div className="dash-loading" role="status"><span className="dash-skeleton" /><span className="dash-skeleton" /><span className="dash-skeleton" /><span className="dash-loading-label">Đang tải dữ liệu…</span></div>;
  return <div aria-busy={query.isFetching}>
    {query.isError && <div className="dash-error" role="alert"><AlertCircle size={18} aria-hidden="true" /><div><strong>Chưa thể cập nhật dữ liệu</strong><p>{apiError(query.error)}</p>{query.data !== undefined && <p>Số liệu bên dưới là lần tải thành công trước đó.</p>}</div><button className="dash-button" type="button" disabled={query.isFetching} onClick={() => void query.refetch()}><RefreshCw size={14} aria-hidden="true" />Thử lại</button></div>}
    {query.isFetching && <p className="dash-refreshing" role="status">Đang cập nhật…</p>}
    {query.data !== undefined && children(query.data)}
  </div>;
}

export function EmptyChart({ message = 'Chưa có dữ liệu trong khoảng thời gian này.' }: { message?: string }) {
  return <div className="dash-empty"><ChartNoAxesCombined size={30} strokeWidth={1.4} aria-hidden="true" /><strong>Chưa có dữ liệu</strong><p>{message}</p><span>Thử chọn khoảng thời gian khác.</span></div>;
}
