import { updateSavedProfileDetails, getCurrentAccessToken, clearAuthSession } from '../../../shared/auth/authSession';
import { ProfileEditDialog } from './components/ProfileEditDialog';
import { PasswordChangeDialog } from './components/PasswordChangeDialog';
import { emptyPassword, getApiError, formatDate, submitClass } from './profileHelpers';
import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CalendarDays, Check, KeyRound, Mail, Pencil, Phone, ShieldCheck, UserRound } from 'lucide-react';
import { AccountSidebar } from '../../../shared/layouts/AccountSidebar';
import { isUnauthorized, retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { profileService } from '../../../shared/api/endpoints/profileApi';
import type { ChangePasswordRequest, CustomerProfile, UpdateProfileRequest } from '../../../shared/api/dto/profile.dto';

export function ProfilePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = getCurrentAccessToken() || '';
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [profileForm, setProfileForm] = useState<UpdateProfileRequest>({ fullName: '', phone: '' });
  const [passwordForm, setPasswordForm] = useState<ChangePasswordRequest>(emptyPassword);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    retryWithRefreshedSession(token, profileService.getProfile)
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setProfileForm({ fullName: data.fullName ?? '', phone: data.phone ?? '' });
        setPageError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (isUnauthorized(error)) {
          clearAuthSession();
          navigate('/login', { replace: true, state: { from: location } });
        } else {
          setPageError(getApiError(error));
        }
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [location, navigate, token]);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSavingProfile(true);
    setProfileError(null);
    setProfileSuccess(null);
    setPasswordSuccess(null);
    try {
      const updated = await retryWithRefreshedSession(token, (validToken) => profileService.updateProfile(validToken, {
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
      }));
      const saved = updated ?? await retryWithRefreshedSession(token, profileService.getProfile);
      setProfile(saved);
      setProfileForm({ fullName: saved.fullName ?? '', phone: saved.phone ?? '' });
      updateSavedProfileDetails(saved);
      setProfileSuccess('Thông tin cá nhân đã được cập nhật.');
      setShowProfileModal(false);
    } catch (error: unknown) {
      if (isUnauthorized(error)) {
        clearAuthSession();
        navigate('/login', { replace: true });
      } else setProfileError(getApiError(error));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);
    setProfileSuccess(null);
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      setPasswordError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setIsChangingPassword(true);
    try {
      await retryWithRefreshedSession(token, (validToken) => profileService.changePassword(validToken, passwordForm));
      setPasswordForm(emptyPassword);
      setPasswordSuccess('Mật khẩu đã được thay đổi.');
      setShowPasswordModal(false);
    } catch (error: unknown) {
      if (isUnauthorized(error)) {
        clearAuthSession();
        navigate('/login', { replace: true });
      } else setPasswordError(getApiError(error));
    } finally {
      setIsChangingPassword(false);
    }
  };

  useEffect(() => {
    if (!showProfileModal && !showPasswordModal) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSavingProfile && !isChangingPassword) {
        setShowProfileModal(false);
        setShowPasswordModal(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isChangingPassword, isSavingProfile, showPasswordModal, showProfileModal]);

  const roleLabel = (role: string) => role.trim().toUpperCase() === 'CUSTOMER' ? 'KHÁCH HÀNG' : role;

  if (!token) {
    const returnUrl = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?returnUrl=${encodeURIComponent(returnUrl)}`} replace />;
  }

  return (
    <main className="min-h-[calc(100vh-7rem)] bg-slate-50/70 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto w-full max-w-[1320px]">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Tài khoản của bạn</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-[28px]">Thông tin cá nhân</h1>
          <p className="mt-1.5 text-sm text-slate-500">Quản lý thông tin tài khoản và bảo mật của bạn.</p>
        </div>

        {pageError && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{pageError}</span></div>}

        <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <AccountSidebar />
          <div className="min-w-0 space-y-5">
            {isLoading ? (
              <div className="h-[360px] animate-pulse rounded-2xl border border-slate-200 bg-white" aria-label="Đang tải thông tin cá nhân" />
            ) : (
              <>
                <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                  <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><UserRound className="h-5 w-5" aria-hidden="true" /></span>
                      <div><h2 className="font-bold text-slate-950">Thông tin tài khoản</h2><p className="mt-0.5 text-xs text-slate-500">Thông tin hồ sơ hiện tại của bạn.</p></div>
                    </div>
                    <button type="button" onClick={() => { setProfileForm({ fullName: profile?.fullName ?? '', phone: profile?.phone ?? '' }); setProfileError(null); setShowProfileModal(true); }} className={submitClass}><Pencil className="h-4 w-4" aria-hidden="true" />Cập nhật hồ sơ</button>
                  </div>
                  {profile && <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Họ và tên</p><p className="mt-2 break-words text-sm font-semibold text-slate-900">{profile.fullName || 'Chưa cập nhật'}</p></div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Email</p><p className="mt-2 flex min-w-0 items-center gap-2 break-all text-sm font-semibold text-slate-900"><Mail className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />{profile.email || 'Chưa cập nhật'}</p></div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Số điện thoại</p><p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-900"><Phone className="h-4 w-4 text-slate-400" aria-hidden="true" />{profile.phone || 'Chưa cập nhật'}</p></div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Trạng thái</p><p className={`mt-2 inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-bold ${profile.status === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}><span className={`h-2 w-2 rounded-full ${profile.status === 1 ? 'bg-emerald-500' : 'bg-slate-400'}`} />{profile.status === 1 ? 'Đang hoạt động' : 'Không hoạt động'}</p></div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:col-span-2"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vai trò</p><div className="mt-2 flex flex-wrap gap-2">{(profile.roles ?? []).length ? profile.roles.map((role) => <span key={role} className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />{roleLabel(role)}</span>) : <span className="text-sm text-slate-500">Chưa có vai trò</span>}</div></div>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:col-span-2"><p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-400" />Ngày tạo: {formatDate(profile.createdAt)}</p><p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-400" />Đăng nhập gần nhất: {formatDate(profile.lastLoginAt)}</p></div>
                  </div>}
                  {profileSuccess && <p role="status" className="mx-5 mb-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 sm:mx-6"><Check className="h-4 w-4" />{profileSuccess}</p>}
                </section>

                <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><KeyRound className="h-5 w-5" aria-hidden="true" /></span><div><h2 className="font-bold text-slate-950">Bảo mật tài khoản</h2><p className="mt-0.5 text-xs text-slate-500">Đổi mật khẩu để bảo vệ tài khoản của bạn.</p></div></div>
                    <button type="button" onClick={() => { setPasswordForm(emptyPassword); setPasswordError(null); setShowPasswordModal(true); }} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><KeyRound className="h-4 w-4" aria-hidden="true" />Đổi mật khẩu</button>
                  </div>
                  {passwordSuccess && <p role="status" className="flex items-center gap-2 text-sm text-emerald-700"><Check className="h-4 w-4" />{passwordSuccess}</p>}
                </section>
              </>
            )}
          </div>
        </div>
      </div>

      {showProfileModal && <ProfileEditDialog
          isSavingProfile={isSavingProfile}
          setShowProfileModal={setShowProfileModal}
          saveProfile={saveProfile}
          profileForm={profileForm}
          setProfileForm={setProfileForm}
          profileError={profileError}
        />}

      {showPasswordModal && <PasswordChangeDialog
          isChangingPassword={isChangingPassword}
          setShowPasswordModal={setShowPasswordModal}
          changePassword={changePassword}
          passwordForm={passwordForm}
          setPasswordForm={setPasswordForm}
          passwordError={passwordError}
        />}
    </main>
  );
}
