import { AddressEditDialog } from './components/AddressEditDialog';
import { AddressDeleteDialog } from './components/AddressDeleteDialog';
import { emptyAddress, getApiError, toAddressForm } from './addressHelpers';
import { getCurrentAccessToken, clearAuthSession } from '../../../shared/auth/authSession';
import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AccountSidebar } from '../../../shared/layouts/AccountSidebar';
import { AlertCircle, MapPin, Pencil, Phone, Plus, Star, Trash2 } from 'lucide-react';
import { authService } from '../../../shared/api/endpoints/authApi';
import { isUnauthorized, retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import {
  checkoutService,
  type NewShippingAddress,
  type ShippingAddress,
} from '../../../shared/api/endpoints/checkoutApi';

export function ProfileAddressesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = getCurrentAccessToken() || '';
  const [addresses, setAddresses] = useState<ShippingAddress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [formData, setFormData] = useState<NewShippingAddress>(emptyAddress);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ShippingAddress | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    const loadProfile = retryWithRefreshedSession(token, async (validToken) => {
        await authService.getCurrentUser(validToken);
        return checkoutService.getAddresses(validToken);
      });

    loadProfile
      .then((savedAddresses) => {
        if (!active) return;
        setAddresses(savedAddresses);
        setPageError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (isUnauthorized(error)) {
          clearAuthSession();
          navigate('/login', { replace: true });
        } else {
          setPageError(getApiError(error));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate, token]);

  const openNewAddressForm = () => {
    setEditingAddressId(null);
    setFormData({ ...emptyAddress, isDefault: addresses.length === 0 });
    setFormError(null);
    setShowAddressForm(true);
  };

  const openEditAddressForm = (address: ShippingAddress) => {
    setEditingAddressId(address.id);
    setFormData(toAddressForm(address));
    setFormError(null);
    setShowAddressForm(true);
  };

  const updateFormField = (field: keyof NewShippingAddress, value: string | boolean) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const reloadAddresses = async () => {
    const savedAddresses = await checkoutService.getAddresses(token);
    setAddresses(savedAddresses);
  };

  const submitAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const requiredDivisions = [formData.provinceCode, formData.districtCode, formData.wardCode];
    if (requiredDivisions.some((value) => !value?.trim())) {
      setFormError('Vui lòng chọn đủ tỉnh/thành phố, quận/huyện và phường/xã.');
      return;
    }
    setIsSaving(true);
    setFormError(null);
    setPageError(null);
    setSuccessMessage(null);

    try {
      if (editingAddressId) {
        await checkoutService.updateAddress(token, editingAddressId, formData);
      } else {
        await checkoutService.createAddress(token, formData);
      }

      setShowAddressForm(false);
      setEditingAddressId(null);
      setSuccessMessage(editingAddressId ? 'Đã cập nhật địa chỉ.' : 'Đã thêm địa chỉ mới.');
      try {
        await reloadAddresses();
      } catch (refreshError: unknown) {
        setPageError(`Đã lưu địa chỉ nhưng không thể tải lại danh sách. ${getApiError(refreshError)}`);
      }
    } catch (saveError: unknown) {
      setFormError(getApiError(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteAddress = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setPageError(null);
    setSuccessMessage(null);
    try {
      await checkoutService.deleteAddress(token, deleteTarget.id);
      setDeleteTarget(null);
      setSuccessMessage('Đã xóa địa chỉ.');
      try {
        await reloadAddresses();
      } catch (refreshError: unknown) {
        setPageError(`Đã xóa địa chỉ nhưng không thể tải lại danh sách. ${getApiError(refreshError)}`);
      }
    } catch (deleteError: unknown) {
      setPageError(getApiError(deleteError));
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const setDefaultAddress = async (address: ShippingAddress) => {
    const payload = { ...toAddressForm(address), isDefault: true };
    setPageError(null);
    setSuccessMessage(null);
    try {
      await checkoutService.updateAddress(token, address.id, payload);
      await reloadAddresses();
      setSuccessMessage('Đã cập nhật địa chỉ mặc định.');
    } catch (updateError: unknown) {
      setPageError(getApiError(updateError));
    }
  };

  const fullAddress = (address: ShippingAddress) =>
    `${address.streetAddress}, ${address.ward}, ${address.district}, ${address.province}`;

  if (!token) {
    const returnUrl = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?returnUrl=${encodeURIComponent(returnUrl)}`} replace />;
  }

  return (
    <main className="min-h-[calc(100vh-7rem)] bg-slate-50/70 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto w-full max-w-[1320px]">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Tài khoản của bạn</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-[28px]">Hồ sơ cá nhân & sổ địa chỉ</h1>
            <p className="mt-1.5 text-sm text-slate-500">Quản lý thông tin tài khoản và địa chỉ nhận hàng.</p>
          </div>
          <span className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm sm:inline-flex">
            <MapPin className="h-3.5 w-3.5 text-blue-600" />
            {addresses.length} địa chỉ đã lưu
          </span>
        </div>

        {pageError && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}
        {successMessage && (
          <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {successMessage}
          </p>
        )}

        {isLoading ? (
          <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]" aria-label="Đang tải hồ sơ">
            <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-[420px] animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
            <AccountSidebar />
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <h2 className="text-base font-bold text-slate-950">Sổ địa chỉ nhận hàng</h2>
                  <p className="mt-1 text-xs text-slate-500">Chọn địa chỉ giao hàng nhanh khi thanh toán.</p>
                </div>
                <button type="button" onClick={openNewAddressForm} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">
                  <Plus className="h-4 w-4" />
                  Thêm địa chỉ
                </button>
              </div>

              {addresses.length === 0 ? (
                <div className="m-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-14 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                    <MapPin className="h-6 w-6" />
                  </span>
                  <h3 className="mt-3 font-bold text-slate-900">Bạn chưa lưu địa chỉ nào</h3>
                  <p className="mt-1.5 text-sm text-slate-500">Thêm địa chỉ để thanh toán nhanh hơn ở lần mua tiếp theo.</p>
                </div>
              ) : (
                <div className="grid gap-3 p-5 sm:p-6">
                  {addresses.map((address) => (
                    <article key={address.id} className={`rounded-xl border p-4 transition sm:p-5 ${address.isDefault ? 'border-blue-200 bg-blue-50/20' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-slate-950">{address.recipientName}</h3>
                            {address.isDefault && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                                <Star className="h-3 w-3 fill-current" />
                                Mặc định
                              </span>
                            )}
                          </div>
                          <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-600">
                            <Phone className="h-3.5 w-3.5 shrink-0" />
                            {address.phone}
                          </p>
                          <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-slate-600">
                            <MapPin className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                            <span className="break-words">{fullAddress(address)}</span>
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                          {!address.isDefault && (
                            <button type="button" onClick={() => setDefaultAddress(address)} className="h-9 rounded-lg px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                              Đặt mặc định
                            </button>
                          )}
                          <button type="button" onClick={() => openEditAddressForm(address)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700">
                            <Pencil className="h-3.5 w-3.5" />
                            Sửa
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(address)} aria-label={`Xóa địa chỉ của ${address.recipientName}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {showAddressForm && (
        <AddressEditDialog
          isSaving={isSaving}
          setShowAddressForm={setShowAddressForm}
          editingAddressId={editingAddressId}
          submitAddress={submitAddress}
          formData={formData}
          updateFormField={updateFormField}
          setFormData={setFormData}
          formError={formError}
        />
      )}

      {deleteTarget && (
        <AddressDeleteDialog
          isDeleting={isDeleting}
          setDeleteTarget={setDeleteTarget}
          deleteTarget={deleteTarget}
          fullAddress={fullAddress}
          deleteAddress={deleteAddress}
        />
      )}
    </main>
  );
}
