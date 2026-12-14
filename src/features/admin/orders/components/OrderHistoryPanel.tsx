import type { OrderDetailsResponse } from '../../../../shared/api/dto/checkout.dto';
import { historyStatusLabel, formatDate } from '../orderHelpers';

interface Props {
  detailTarget: OrderDetailsResponse;
}

export function OrderHistoryPanel({ detailTarget }: Props) {
  return (
    <section aria-labelledby="order-history-title">
      <h3 id="order-history-title" className="mb-3 text-base font-bold text-slate-900">Lịch sử trạng thái</h3>
      {detailTarget.statusHistory?.length ? (
        <ol className="space-y-0 rounded-2xl border border-slate-200 p-4 sm:p-5">
          {detailTarget.statusHistory.map((history, index) => (
            <li key={`${history.createdAt ?? 'history'}-${history.toStatus}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
              {index < detailTarget.statusHistory!.length - 1 && <span aria-hidden="true" className="absolute left-[5px] top-3 h-full w-px bg-slate-200" />}
              <span aria-hidden="true" className="relative mt-1.5 h-3 w-3 shrink-0 rounded-full border-2 border-blue-500 bg-white" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">
                  {history.fromStatus ? `${historyStatusLabel(history.fromStatus)} → ` : ''}{historyStatusLabel(history.toStatus)}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {formatDate(history.createdAt)} <span aria-hidden="true">·</span> Nguồn: {history.source ?? '—'} <span aria-hidden="true">·</span> Người cập nhật: {history.changedByUserId ?? '—'}
                </p>
                {history.note && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{history.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">Chưa có lịch sử trạng thái.</p>
      )}
    </section>
  );
}
