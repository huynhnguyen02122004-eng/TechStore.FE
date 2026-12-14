import { useState, type FormEvent } from 'react';
import { ShieldCheck } from "lucide-react";
import type { SupplierResponse, SupplierStatus } from "../../../../shared/api/dto/suppliers.dto";
import { ErrorState, fieldClass, primaryClass, secondaryClass } from "../../../../shared/components/AdminDataUI";

export function SupplierForm({ supplier, busy, error, onSave, onClose }: {
  supplier?: SupplierResponse; busy: boolean; error: unknown;
  onSave: (data: { name: string; phone: string | null; email: string | null; address: string | null; status: SupplierStatus }) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(supplier?.name ?? '');
  const [phone, setPhone] = useState(supplier?.phone ?? '');
  const [email, setEmail] = useState(supplier?.email ?? '');
  const [address, setAddress] = useState(supplier?.address ?? '');
  const [status, setStatus] = useState<SupplierStatus>(supplier?.status ?? 'ACTIVE');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !name.trim()) return;
    onSave({ name: name.trim(), phone: phone.trim() || null, email: email.trim() || null, address: address.trim() || null, status });
  };
  return <form onSubmit={submit} className="space-y-5">
    <fieldset disabled={busy} className="space-y-5">
      <label className="block text-sm font-semibold">Tên nhà cung cấp <span className="text-red-600">*</span><input autoFocus required maxLength={200} pattern=".*\S.*" value={name} onChange={(event) => setName(event.target.value)} className={`${fieldClass} mt-2`} placeholder="Nhập tên công ty hoặc nhà cung cấp" /></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Số điện thoại<input type="tel" maxLength={20} pattern="\+?[0-9\(\) .\-]{6,20}" title="Nhập số điện thoại hợp lệ, tối đa 20 ký tự." value={phone} onChange={(event) => setPhone(event.target.value)} className={`${fieldClass} mt-2`} placeholder="VD: 0901 234 567" /></label>
        <label className="block text-sm font-semibold">Email<input type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className={`${fieldClass} mt-2`} placeholder="contact@company.vn" /></label>
      </div>
      <label className="block text-sm font-semibold">Địa chỉ<textarea rows={3} value={address} onChange={(event) => setAddress(event.target.value)} className={`${fieldClass} mt-2 resize-y`} placeholder="Địa chỉ liên hệ của nhà cung cấp" /></label>
      {supplier ? <label className="block text-sm font-semibold">Trạng thái hợp tác<select value={status} onChange={(event) => setStatus(event.target.value as SupplierStatus)} className={`${fieldClass} mt-2`}><option value="ACTIVE">Đang hợp tác</option><option value="INACTIVE">Ngưng hợp tác</option></select><span className="mt-2 block text-sm font-normal text-slate-500">Chọn “Đang hợp tác” để khôi phục nhà cung cấp.</span></label> : <p className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm leading-6 text-blue-800"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />Nhà cung cấp mới sẽ ở trạng thái đang hợp tác và có thể được chọn khi tạo phiếu nhập.</p>}
    </fieldset>
    {Boolean(error) && <ErrorState error={error} />}
    <div className="flex justify-end gap-3 border-t border-slate-100 pt-5"><button type="button" disabled={busy} onClick={onClose} className={secondaryClass}>Đóng</button><button type="submit" disabled={busy || !name.trim()} className={primaryClass}>{busy ? 'Đang lưu…' : supplier ? 'Lưu thay đổi' : 'Thêm nhà cung cấp'}</button></div>
  </form>;
}
