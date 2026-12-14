import type { FormEvent } from 'react';
import { X } from "lucide-react";
import type { AdminUser, UserRole } from "../../../../shared/api/dto/users.dto";
import { roles, roleLabels, buttonClass } from "../userHelpers";

interface Props {
  roleTarget: AdminUser;
  setRoleTarget: (value: AdminUser | null) => void;
  savingRoles: boolean;
  saveRoles: (event: FormEvent<HTMLFormElement>) => void;
  isOwner: boolean;
  selectedRoles: UserRole[];
  toggleRole: (role: UserRole) => void;
  roleError: string | null;
}

export function UserRolesDialog({
  roleTarget,
  setRoleTarget,
  savingRoles,
  saveRoles,
  isOwner,
  selectedRoles,
  toggleRole,
  roleError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingRoles) setRoleTarget(null); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="user-roles-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4"><div><h2 id="user-roles-title" className="text-lg font-bold text-slate-950">Quản lý vai trò</h2><p className="mt-1 text-sm text-slate-500">Chọn các vai trò cho {roleTarget.email}.</p></div><button type="button" disabled={savingRoles} onClick={() => setRoleTarget(null)} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button></div>
        <form onSubmit={saveRoles} className="mt-5 space-y-4"><fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold text-slate-700">Vai trò tài khoản</legend>{roles.map((role) => { const isPrivileged = role === 'OWNER' || role === 'ADMIN'; const disabled = !isOwner && isPrivileged; return <label key={role} className={`flex min-h-12 items-center gap-3 rounded-xl border px-3.5 ${disabled ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-70' : 'cursor-pointer border-slate-200 hover:border-blue-200 hover:bg-blue-50/40'}`}><input type="checkbox" checked={selectedRoles.includes(role)} disabled={disabled || savingRoles} onChange={() => toggleRole(role)} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" /><span className="flex-1 text-sm font-medium text-slate-800">{roleLabels[role]}</span><span className="text-[10px] font-semibold text-slate-400">{role}</span></label>; })}</fieldset>{!isOwner && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">Chỉ OWNER có thể gán hoặc gỡ vai trò ADMIN và OWNER.</p>}{roleError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{roleError}</p>}<div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={savingRoles} onClick={() => setRoleTarget(null)} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Hủy</button><button type="submit" disabled={savingRoles || selectedRoles.length === 0} className={buttonClass}>{savingRoles && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{savingRoles ? 'Đang lưu...' : 'Lưu vai trò'}</button></div></form>
      </section>
    </div>
  );
}
