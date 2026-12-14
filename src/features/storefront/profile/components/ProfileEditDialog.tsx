import type { FormEvent } from 'react';
import { X } from "lucide-react";
import type { UpdateProfileRequest } from "../../../../shared/api/dto/profile.dto";
import type { Dispatch, SetStateAction } from 'react';
import { inputClass, submitClass } from "../profileHelpers";

interface Props {
  isSavingProfile: boolean;
  setShowProfileModal: (value: boolean) => void;
  saveProfile: (event: FormEvent<HTMLFormElement>) => void;
  profileForm: UpdateProfileRequest;
  setProfileForm: Dispatch<SetStateAction<UpdateProfileRequest>>;
  profileError: string | null;
}

export function ProfileEditDialog({
  isSavingProfile,
  setShowProfileModal,
  saveProfile,
  profileForm,
  setProfileForm,
  profileError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSavingProfile) setShowProfileModal(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="profile-modal-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4"><div><h2 id="profile-modal-title" className="text-lg font-bold text-slate-950">Cập nhật hồ sơ</h2><p className="mt-1 text-sm text-slate-500">Chỉ có thể cập nhật họ tên và số điện thoại.</p></div><button type="button" onClick={() => setShowProfileModal(false)} disabled={isSavingProfile} aria-label="Đóng" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button></div>
        <form onSubmit={saveProfile} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold text-slate-700">Họ và tên<input required autoFocus maxLength={150} autoComplete="name" value={profileForm.fullName} onChange={(event) => setProfileForm((current) => ({ ...current, fullName: event.target.value }))} className={inputClass} /></label>
          <label className="block text-sm font-semibold text-slate-700">Số điện thoại<input type="tel" autoComplete="tel" maxLength={30} value={profileForm.phone} onChange={(event) => setProfileForm((current) => ({ ...current, phone: event.target.value }))} className={inputClass} placeholder="Nhập số điện thoại" /></label>
          {profileError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{profileError}</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={() => setShowProfileModal(false)} disabled={isSavingProfile} className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Hủy</button><button type="submit" disabled={isSavingProfile} className={submitClass}>{isSavingProfile && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{isSavingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}</button></div>
        </form>
      </section>
    </div>
  );
}
