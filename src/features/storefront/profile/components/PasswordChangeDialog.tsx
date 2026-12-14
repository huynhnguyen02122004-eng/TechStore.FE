import type { FormEvent } from 'react';
import { X } from "lucide-react";
import type { ChangePasswordRequest } from "../../../../shared/api/dto/profile.dto";
import type { Dispatch, SetStateAction } from 'react';
import { inputClass, submitClass } from "../profileHelpers";

interface Props {
  isChangingPassword: boolean;
  setShowPasswordModal: (value: boolean) => void;
  changePassword: (event: FormEvent<HTMLFormElement>) => void;
  passwordForm: ChangePasswordRequest;
  setPasswordForm: Dispatch<SetStateAction<ChangePasswordRequest>>;
  passwordError: string | null;
}

export function PasswordChangeDialog({
  isChangingPassword,
  setShowPasswordModal,
  changePassword,
  passwordForm,
  setPasswordForm,
  passwordError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !isChangingPassword) setShowPasswordModal(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="password-modal-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4"><div><h2 id="password-modal-title" className="text-lg font-bold text-slate-950">Đổi mật khẩu</h2><p className="mt-1 text-sm text-slate-500">Nhập mật khẩu hiện tại và thiết lập mật khẩu mới.</p></div><button type="button" onClick={() => setShowPasswordModal(false)} disabled={isChangingPassword} aria-label="Đóng" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button></div>
        <form onSubmit={changePassword} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold text-slate-700">Mật khẩu hiện tại<input required autoFocus type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))} className={inputClass} /></label>
          <label className="block text-sm font-semibold text-slate-700">Mật khẩu mới<input required type="password" autoComplete="new-password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))} className={inputClass} /></label>
          <label className="block text-sm font-semibold text-slate-700">Xác nhận mật khẩu mới<input required type="password" autoComplete="new-password" value={passwordForm.confirmNewPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, confirmNewPassword: event.target.value }))} className={inputClass} /></label>
          {passwordError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{passwordError}</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={() => setShowPasswordModal(false)} disabled={isChangingPassword} className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Hủy</button><button type="submit" disabled={isChangingPassword} className={submitClass}>{isChangingPassword && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{isChangingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</button></div>
        </form>
      </section>
    </div>
  );
}
