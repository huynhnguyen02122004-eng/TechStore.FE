import { AddressDivisionFields } from "../../../../shared/components/AddressDivisionFields";
import { MapPin, Plus } from "lucide-react";
import type { NewShippingAddress, ShippingAddress } from '../../../../shared/api/endpoints/checkoutApi';
import type { Dispatch, SetStateAction } from 'react';
import type { ShippingFeeResponse } from "../../../../shared/api/dto/checkout.dto";

interface Props {
  isLoadingAddresses: boolean;
  addresses: ShippingAddress[];
  useNewAddress: boolean;
  selectedAddressId: string;
  setSelectedAddressId: (value: string) => void;
  setUseNewAddress: (value: boolean) => void;
  newAddress: NewShippingAddress;
  updateNewAddress: (field: keyof NewShippingAddress, value: string) => void;
  setNewAddress: Dispatch<SetStateAction<NewShippingAddress>>;
  isCalculatingShipping: boolean;
  shippingQuote: ShippingFeeResponse | null;
  shippingFeeError: string | null;
}

export function CheckoutAddressSection({
  isLoadingAddresses,
  addresses,
  useNewAddress,
  selectedAddressId,
  setSelectedAddressId,
  setUseNewAddress,
  newAddress,
  updateNewAddress,
  setNewAddress,
  isCalculatingShipping,
  shippingQuote,
  shippingFeeError,
}: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <MapPin className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-bold">Địa chỉ nhận hàng</h2>
    <p className="text-xs text-slate-500">Phí giao hàng sẽ được tính tự động theo địa chỉ</p>
        </div>
      </div>
    
      {isLoadingAddresses ? (
        <div className="space-y-3" aria-label="Đang tải địa chỉ">
          <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ) : (
        <>
          {addresses.map((address) => (
            <label key={address.id} className={`mb-3 flex cursor-pointer gap-3 rounded-xl border p-4 ${
              !useNewAddress && selectedAddressId === address.id ? 'border-blue-500 bg-blue-50/60' : 'border-slate-200'
            }`}>
              <input
                type="radio"
                name="shippingAddress"
                checked={!useNewAddress && selectedAddressId === address.id}
                onChange={() => {
                  setSelectedAddressId(address.id);
                  setUseNewAddress(false);
                }}
                className="mt-1 accent-blue-600"
              />
              <span className="min-w-0 text-sm">
                <strong>{address.recipientName}</strong> <span className="text-slate-500">· {address.phone}</span>
                {address.isDefault && <span className="ml-2 rounded bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">Mặc định</span>}
                <span className="mt-1 block text-slate-500">
                  {address.streetAddress}, {address.ward}, {address.district}, {address.province}
                </span>
              </span>
            </label>
          ))}
    
          <label className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${
            useNewAddress ? 'border-blue-500 bg-blue-50/60' : 'border-slate-200'
          }`}>
            <input
              type="radio"
              name="shippingAddress"
              checked={useNewAddress}
              onChange={() => {
                setSelectedAddressId('');
                setUseNewAddress(true);
              }}
              className="mt-1 accent-blue-600"
            />
            <span className="flex items-center gap-2 text-sm font-semibold text-blue-700">
              <Plus className="h-4 w-4" />
              Giao đến địa chỉ mới
            </span>
          </label>
    
          {useNewAddress && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">
                Tên người nhận
                <input required value={newAddress.recipientName} onChange={(event) => updateNewAddress('recipientName', event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </label>
              <label className="text-sm font-medium">
                Số điện thoại
                <input required type="tel" value={newAddress.phone} onChange={(event) => updateNewAddress('phone', event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </label>
              <AddressDivisionFields
                address={newAddress}
                onChange={(divisions) => setNewAddress((current) => ({ ...current, ...divisions }))}
              />
              <label className="text-sm font-medium sm:col-span-2">
                Số nhà, tên đường
                <input required value={newAddress.streetAddress} onChange={(event) => updateNewAddress('streetAddress', event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </label>
              <p className="text-xs text-slate-500 sm:col-span-2">Địa chỉ mới sẽ được lưu cùng đơn hàng.</p>
            </div>
          )}
          {isCalculatingShipping && <p role="status" className="mt-3 text-sm text-blue-700">Đang tính phí giao hàng…</p>}
          {shippingQuote && <p role="status" className="mt-3 text-xs text-emerald-700">Đã cập nhật phí giao hàng theo địa chỉ.</p>}
          {shippingFeeError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Không tính được phí giao hàng: {shippingFeeError}</p>}
        </>
      )}
    </section>
  );
}
