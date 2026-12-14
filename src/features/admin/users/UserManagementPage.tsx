import { UserStatusDialog } from './components/UserStatusDialog';
import { UserRolesDialog } from './components/UserRolesDialog';
import { UserDetailDialog } from './components/UserDetailDialog';
import {
  roles,
  statusOptions,
  roleLabels,
  inputClass,
  statusLabel,
  statusClass,
  formatDate,
  getError,
  type StatusTarget,
} from './userHelpers';
import { getCurrentAccessToken, clearAuthSession, getSavedUserProfile } from '../../../shared/auth/authSession';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Check, ChevronLeft, ChevronRight, Eye, KeyRound, RefreshCw, Search, Users } from 'lucide-react';
import { isUnauthorized, retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { usersService } from '../../../shared/api/endpoints/usersApi';
import type {
  AdminUser,
  AdminUserDetails,
  PagedUsersResponse,
  UserRole,
  UserStatus,
} from '../../../shared/api/dto/users.dto';

export function UserManagementPage() {
  const navigate = useNavigate();
  const token = getCurrentAccessToken() || '';
  const currentUser = getSavedUserProfile();
  const isOwner = (currentUser?.roles ?? []).some((role) => role.trim().toUpperCase() === 'OWNER');
  const sortBy = 'createdat';
  const isDescending = true;
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pageInfo, setPageInfo] = useState<PagedUsersResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [reload, setReload] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUserDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<StatusTarget | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);
  const [roleTarget, setRoleTarget] = useState<AdminUser | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([]);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [savingRoles, setSavingRoles] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setPageNumber(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  const requestKey = `${pageNumber}:${pageSize}:${search}:${roleFilter}:${statusFilter}:${sortBy}:${isDescending}:${reload}`;
  const isLoading = loadedKey !== requestKey;
  useEffect(() => {
    let active = true;
    retryWithRefreshedSession(token, (validToken) => usersService.getUsers(validToken, {
      pageNumber,
      pageSize,
      search: search || undefined,
      role: roleFilter || undefined,
      status: statusFilter || undefined,
      sortBy,
      isDescending,
    }))
      .then((response) => {
        if (!active) return;
        setUsers(response.items ?? []);
        setPageInfo(response);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        if (isUnauthorized(reason)) {
          clearAuthSession();
          navigate('/login', { replace: true });
        } else setError(getError(reason));
      })
      .finally(() => { if (active) setLoadedKey(requestKey); });
    return () => { active = false; };
  }, [token, pageNumber, pageSize, search, roleFilter, statusFilter, sortBy, isDescending, reload, requestKey, navigate]);

  const openDetails = async (user: AdminUser) => {
    setDetail(user as AdminUserDetails);
    setDetailLoading(true);
    setDetailError(null);
    try {
      const response = await retryWithRefreshedSession(token, (validToken) => usersService.getUser(validToken, user.id));
      setDetail(response);
    } catch (reason: unknown) {
      if (isUnauthorized(reason)) {
        clearAuthSession();
        navigate('/login', { replace: true });
      } else setDetailError(getError(reason));
    } finally {
      setDetailLoading(false);
    }
  };

  const saveStatus = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!statusTarget) return;
    setSavingStatus(true);
    setStatusError(null);
    setError(null);
    setNotice(null);
    try {
      const updated = await retryWithRefreshedSession(token, (validToken) => usersService.updateStatus(validToken, statusTarget.user.id, {
        status: statusTarget.status,
        reason: statusReason.trim(),
      }));
      setUsers((current) => current.map((user) => user.id === updated.id ? { ...user, ...updated } : user));
      setPageNumber(1);
      setReload((value) => value + 1);
      setNotice(`Đã cập nhật trạng thái tài khoản ${statusTarget.user.email}.`);
      setStatusTarget(null);
      setStatusReason('');
    } catch (reason: unknown) {
      if (isUnauthorized(reason)) {
        clearAuthSession();
        navigate('/login', { replace: true });
      } else setStatusError(getError(reason));
    } finally {
      setSavingStatus(false);
    }
  };

  const openRoleEditor = (user: AdminUser) => {
    setRoleTarget(user);
    setSelectedRoles(user.roles ?? []);
    setRoleError(null);
  };

  const toggleRole = (role: UserRole) => {
    setSelectedRoles((current) => current.includes(role) ? current.filter((item) => item !== role) : [...current, role]);
  };

  const saveRoles = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!roleTarget) return;
    if (!selectedRoles.length) {
      setRoleError('Tài khoản phải có ít nhất một vai trò.');
      return;
    }
    setSavingRoles(true);
    setRoleError(null);
    setError(null);
    setNotice(null);
    try {
      const updated = await retryWithRefreshedSession(token, (validToken) => usersService.updateRoles(validToken, roleTarget.id, { roles: selectedRoles }));
      setUsers((current) => current.map((user) => user.id === updated.id ? { ...user, ...updated } : user));
      setPageNumber(1);
      setReload((value) => value + 1);
      setNotice(`Đã cập nhật vai trò cho ${roleTarget.email}.`);
      setRoleTarget(null);
    } catch (reason: unknown) {
      if (isUnauthorized(reason)) {
        clearAuthSession();
        navigate('/login', { replace: true });
      } else setRoleError(getError(reason));
    } finally {
      setSavingRoles(false);
    }
  };

  useEffect(() => {
    const hasModal = Boolean(statusTarget || roleTarget || detail);
    if (!hasModal) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || savingStatus || savingRoles) return;
      setStatusTarget(null);
      setRoleTarget(null);
      setDetail(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [detail, roleTarget, savingRoles, savingStatus, statusTarget]);

  const changeFilter = (change: () => void) => {
    setPageNumber(1);
    change();
  };

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Quản trị hệ thống</p><h1 className="mt-1 text-2xl font-extrabold">Quản lý người dùng</h1><p className="mt-1 text-sm text-slate-500">Tìm kiếm tài khoản, xem hồ sơ và quản lý quyền truy cập.</p></div>
          <button type="button" onClick={() => setReload((value) => value + 1)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"><RefreshCw className="h-4 w-4" aria-hidden="true" />Tải lại</button>
        </div>

        {error && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{error}</span></div>}
        {notice && <p role="status" className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><Check className="h-4 w-4" />{notice}</p>}

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(320px,1fr)_220px_220px] xl:items-center">
            <label className="relative block"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" /><input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Tìm email, họ tên, số điện thoại" aria-label="Tìm người dùng" className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <select aria-label="Lọc theo vai trò" value={roleFilter} onChange={(event) => changeFilter(() => setRoleFilter(event.target.value as UserRole | ''))} className={inputClass}><option value="">Tất cả vai trò</option>{roles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}</select>
            <select aria-label="Lọc theo trạng thái" value={statusFilter} onChange={(event) => changeFilter(() => setStatusFilter(event.target.value ? Number(event.target.value) as UserStatus : ''))} className={inputClass}><option value="">Tất cả trạng thái</option>{statusOptions.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th scope="col" className="px-5 py-3 font-semibold">Người dùng</th><th scope="col" className="px-5 py-3 font-semibold">Số điện thoại</th><th scope="col" className="px-5 py-3 font-semibold">Vai trò</th><th scope="col" className="px-5 py-3 font-semibold">Trạng thái</th><th scope="col" className="px-5 py-3 font-semibold">Đăng nhập gần nhất</th><th scope="col" className="px-5 py-3 text-right font-semibold">Thao tác</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? <tr><td colSpan={6} className="px-5 py-14 text-center text-slate-500"><span className="mx-auto mb-2 block h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />Đang tải danh sách...</td></tr> : users.length === 0 ? <tr><td colSpan={6} className="px-5 py-14 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Users className="h-5 w-5" /></span><p className="mt-3 font-semibold text-slate-700">Không tìm thấy người dùng</p><p className="mt-1 text-xs text-slate-500">Thử thay đổi từ khóa hoặc bộ lọc.</p></td></tr> : users.map((user) => {
                  const isSelf = user.id === currentUser?.id;
                  return <tr key={user.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4"><div className="font-semibold text-slate-900">{user.fullName || 'Chưa cập nhật'}</div><div className="mt-1 text-xs text-slate-500">{user.email}</div></td>
                    <td className="px-5 py-4 text-slate-600">{user.phone || '—'}</td>
                    <td className="px-5 py-4"><div className="flex max-w-[220px] flex-wrap gap-1.5">{(user.roles ?? []).map((role) => <span key={role} className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">{roleLabels[role] ?? role}</span>)}</div></td>
                    <td className="px-5 py-4"><span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClass(user.status)}`}>{statusLabel(user.status)}</span></td>
                    <td className="px-5 py-4 text-xs text-slate-600">{formatDate(user.lastLoginAt)}</td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => void openDetails(user)} aria-label={`Xem chi tiết ${user.email}`} title="Xem chi tiết" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                      <button type="button" onClick={() => openRoleEditor(user)} aria-label={`Sửa vai trò ${user.email}`} title="Quản lý vai trò" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"><KeyRound className="h-4 w-4" /></button>
                      <button type="button" onClick={() => { setStatusTarget({ user, status: user.status }); setStatusReason(''); setStatusError(null); }} disabled={isSelf} aria-label={isSelf ? 'Không thể thay đổi trạng thái tài khoản của chính mình' : `Đổi trạng thái ${user.email}`} title={isSelf ? 'Không thể đổi trạng thái tài khoản của chính mình' : 'Đổi trạng thái'} className="flex h-9 items-center justify-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-40">Trạng thái</button>
                    </div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500"><span>{pageInfo ? `${pageInfo.totalCount.toLocaleString('vi-VN')} người dùng` : '—'}</span><label className="flex items-center gap-2">Hiển thị<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPageNumber(1); }} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option><option value={100}>100</option></select></label></div>
            <div className="flex items-center justify-between gap-3 sm:justify-end"><span className="text-xs text-slate-500">Trang {pageInfo?.pageNumber ?? pageNumber} / {Math.max(pageInfo?.totalPages ?? 1, 1)}</span><div className="flex gap-1"><button type="button" disabled={!pageInfo?.hasPreviousPage || isLoading} onClick={() => setPageNumber((page) => Math.max(1, page - 1))} aria-label="Trang trước" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button><button type="button" disabled={!pageInfo?.hasNextPage || isLoading} onClick={() => setPageNumber((page) => page + 1)} aria-label="Trang sau" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button></div></div>
          </div>
        </section>
      </div>

      {statusTarget && <UserStatusDialog
          statusTarget={statusTarget}
          setStatusTarget={setStatusTarget}
          savingStatus={savingStatus}
          saveStatus={saveStatus}
          statusReason={statusReason}
          setStatusReason={setStatusReason}
          statusError={statusError}
        />}

      {roleTarget && <UserRolesDialog
          roleTarget={roleTarget}
          setRoleTarget={setRoleTarget}
          savingRoles={savingRoles}
          saveRoles={saveRoles}
          isOwner={isOwner}
          selectedRoles={selectedRoles}
          toggleRole={toggleRole}
          roleError={roleError}
        />}

      {detail && <UserDetailDialog
          detail={detail}
          setDetail={setDetail}
          detailLoading={detailLoading}
          detailError={detailError}
        />}
    </main>
  );
}
