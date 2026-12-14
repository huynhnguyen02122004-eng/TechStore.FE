import { CalendarDays, UserRound, X } from "lucide-react";
import type { AdminUserDetails } from "../../../../shared/api/dto/users.dto";
import { roleLabels, statusLabel, statusClass, formatDate } from "../userHelpers";

interface Props {
  detail: AdminUserDetails;
  setDetail: (value: AdminUserDetails | null) => void;
  detailLoading: boolean;
  detailError: string | null;
}

export function UserDetailDialog({
  detail,
  setDetail,
  detailLoading,
  detailError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetail(null); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="user-detail-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><UserRound className="h-5 w-5" /></span><div><h2 id="user-detail-title" className="text-lg font-bold text-slate-950">Chi tiết người dùng</h2><p className="mt-0.5 text-xs text-slate-500">Thông tin tài khoản và địa chỉ đã lưu.</p></div></div><button type="button" onClick={() => setDetail(null)} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
        {detailLoading ? <div className="py-12 text-center text-sm text-slate-500"><span className="mx-auto mb-2 block h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />Đang tải thông tin...</div> : detailError ? <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{detailError}</p> : <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-3.5"><p className="text-xs text-slate-500">Họ và tên</p><p className="mt-1 text-sm font-semibold">{detail.fullName || 'Chưa cập nhật'}</p></div><div className="rounded-xl bg-slate-50 p-3.5"><p className="text-xs text-slate-500">Email</p><p className="mt-1 break-all text-sm font-semibold">{detail.email}</p></div><div className="rounded-xl bg-slate-50 p-3.5"><p className="text-xs text-slate-500">Số điện thoại</p><p className="mt-1 text-sm font-semibold">{detail.phone || '—'}</p></div><div className="rounded-xl bg-slate-50 p-3.5"><p className="text-xs text-slate-500">Trạng thái</p><span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(detail.status)}`}>{statusLabel(detail.status)}</span></div><div className="rounded-xl bg-slate-50 p-3.5 sm:col-span-2"><p className="text-xs text-slate-500">Vai trò</p><div className="mt-2 flex flex-wrap gap-1.5">{detail.roles.map((role) => <span key={role} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{roleLabels[role] ?? role}</span>)}</div></div></div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500"><span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />Tạo: {formatDate(detail.createdAt)}</span><span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />Cập nhật: {formatDate(detail.updatedAt)}</span><span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />Đăng nhập: {formatDate(detail.lastLoginAt)}</span></div>
          <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-bold text-slate-900">Địa chỉ nhận hàng ({detail.addresses?.length ?? 0})</h3>{!detail.addresses?.length ? <p className="mt-3 rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">Người dùng chưa lưu địa chỉ.</p> : <div className="mt-3 space-y-2">{detail.addresses.map((address) => <article key={address.id} className="rounded-xl border border-slate-200 p-3.5"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold">{address.receiverName}</p>{address.isDefault && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Mặc định</span>}</div><p className="mt-1 text-xs text-slate-600">{address.receiverPhone}</p><p className="mt-1 text-sm leading-5 text-slate-600">{[address.addressLine, address.ward, address.district, address.province].filter(Boolean).join(', ')}</p></article>)}</div>}</div>
        </>}
      </section>
    </div>
  );
}
