import { isValidLogoUrl, isValidLogoFile } from '../brandHelpers';
import type { FormEvent, Dispatch, SetStateAction } from 'react';
import { X } from 'lucide-react';
import type { BrandMutation } from '../../../../../shared/api/endpoints/catalogApi';

interface Props {
  isSaving: boolean;
  setIsFormOpen: (value: boolean) => void;
  editingBrandId: string | null;
  submitBrand: (event: FormEvent<HTMLFormElement>) => void;
  formData: BrandMutation;
  setFormData: Dispatch<SetStateAction<BrandMutation>>;
  setLogoFile: (value: File | null) => void;
  setLogoUrlError: (value: string | null) => void;
  setLogoPreview: (value: string) => void;
  logoUrlError: string | null;
  logoPreview: string;
  formError: string | null;
}

export function BrandFormDialog({
  isSaving,
  setIsFormOpen,
  editingBrandId,
  submitBrand,
  formData,
  setFormData,
  setLogoFile,
  setLogoUrlError,
  setLogoPreview,
  logoUrlError,
  logoPreview,
  formError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isSaving) setIsFormOpen(false);
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="brand-form-title" className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="brand-form-title" className="text-lg font-bold">{editingBrandId ? 'Cập nhật thương hiệu' : 'Thêm thương hiệu'}</h2>
            <p className="mt-1 text-sm text-slate-500">Tên giúp nhận diện thương hiệu; logo giúp phân biệt nhanh trong danh sách.</p>
          </div>
          <button type="button" onClick={() => setIsFormOpen(false)} disabled={isSaving} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={submitBrand} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold">Tên thương hiệu <span className="text-red-500">*</span>
            <input
              required
              autoFocus
              value={formData.name}
              onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
              placeholder="Ví dụ: Apple"
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>
          <label className="block text-sm font-semibold" htmlFor="brand-logo-file">Tải logo (JPG, PNG, WebP; tối đa 5 MB)
            <input id="brand-logo-file" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="mt-1.5 block w-full text-sm font-normal" onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setLogoFile(file);
              setLogoUrlError(file && !isValidLogoFile(file) ? 'Chỉ hỗ trợ ảnh JPG, JPEG, PNG hoặc WebP tối đa 5 MB.' : null);
              if (file && isValidLogoFile(file)) setLogoPreview(URL.createObjectURL(file));
            }} />
          </label>
          <label className="block text-sm font-semibold" htmlFor="brand-logo-url">Logo URL (tùy chọn)
            <input
              id="brand-logo-url"
              type="url"
              inputMode="url"
              autoComplete="url"
              value={formData.logoUrl ?? ''}
              onChange={(event) => {
                setFormData((current) => ({ ...current, logoUrl: event.target.value }));
                if (logoUrlError) setLogoUrlError(null);
              }}
              onBlur={() => {
                const value = formData.logoUrl?.trim() ?? '';
                setLogoUrlError(!value
                  ? 'Có thể nhập URL logo hoặc tải ảnh lên; để trống nếu không muốn dùng logo.'
                  : !isValidLogoUrl(value)
                    ? 'Dùng URL HTTPS trên res.cloudinary.com, tối đa 1000 ký tự.'
                    : null);
              }}
              aria-invalid={Boolean(logoUrlError)}
              aria-describedby={logoUrlError ? 'brand-logo-help brand-logo-error' : 'brand-logo-help'}
              placeholder="https://example.com/logo.png"
              className={`mt-1.5 h-11 w-full rounded-xl border px-3 font-normal outline-none focus:ring-2 ${logoUrlError ? 'border-red-300 focus:border-red-500 focus:ring-red-100' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'}`}
            />
            <span id="brand-logo-help" className="mt-1 block text-xs font-normal text-slate-500">Dán URL ảnh công khai; logo sẽ được xem trước bên dưới.</span>
            {logoUrlError && <span id="brand-logo-error" role="alert" className="mt-1 block text-xs font-normal text-red-600">{logoUrlError}</span>}
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-blue-50 to-indigo-100 text-lg font-extrabold text-blue-700">
              {(formData.name.trim().slice(0, 1) || '?').toUpperCase()}
              {(logoPreview || formData.logoUrl?.trim()) && (
                <img key={logoPreview || formData.logoUrl?.trim()} src={logoPreview || formData.logoUrl?.trim()} alt="" onError={(event) => { event.currentTarget.hidden = true; }} className="absolute inset-0 h-full w-full bg-white object-contain p-1" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Xem trước</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-slate-800">{formData.name.trim() || 'Tên thương hiệu'}</p>
            </div>
          </div>
          {formError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="mt-5 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setIsFormOpen(false)} disabled={isSaving} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Hủy
            </button>
            <button type="submit" disabled={isSaving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {isSaving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {isSaving ? 'Đang lưu...' : 'Lưu thương hiệu'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
