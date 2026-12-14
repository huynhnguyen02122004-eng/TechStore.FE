import { CheckoutAddressSection } from './components/CheckoutAddressSection';
import { CheckoutPaymentSection } from './components/CheckoutPaymentSection';
import { CheckoutSummary } from './components/CheckoutSummary';
import { emptyAddress, getApiError } from "./checkoutHelpers";
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AlertCircle, ArrowLeft, PackageCheck, Truck } from "lucide-react";
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { getInactiveProductCartError, notifyCartUpdated } from '../cart';
import { useAccountCart } from '../cart';
import { useShippingQuote } from './useShippingQuote';
import {
  checkoutService,
  type CheckoutRequest,
  type CheckoutResponse,
  type NewShippingAddress,
  type PaymentMethod,
  type ShippingAddress,
} from '../../../shared/api/endpoints/checkoutApi';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { accessToken: token, accountId, version, cartQuery } = useAccountCart();
  const cartItems = cartQuery.data?.items ?? [];
  const requiresLoginToCheckout = !token;
  const [addresses, setAddresses] = useState<ShippingAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [useNewAddress, setUseNewAddress] = useState(true);
  const [newAddress, setNewAddress] = useState<NewShippingAddress>(emptyAddress);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [notes, setNotes] = useState('');
  const [pendingPaymentOrderId, setPendingPaymentOrderId] = useState<string | null>(null);
  const cartSubtotal = cartQuery.data?.subtotal ?? 0;
  const [addressesLoadedForToken, setAddressesLoadedForToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtotal = cartSubtotal;
  const isLoadingCart = Boolean(token) && cartQuery.isFetching;
  const isLoadingAddresses =
    Boolean(token) && addressesLoadedForToken !== token;
  const cartLoadError = cartQuery.error
    ? getInactiveProductCartError(cartQuery.error) ?? getApiError(cartQuery.error)
    : null;
  const visibleError = error ?? cartLoadError;
  const shippingQuoteQuery = useShippingQuote({
    token,
    accountId,
    sessionVersion: version,
    cartReady: Boolean(token) && !cartQuery.isPending,
    itemCount: cartItems.length,
    useNewAddress,
    selectedAddressId,
    newAddress,
    note: notes,
  });
  const shippingQuote = shippingQuoteQuery.quote;
  const isCalculatingShipping = shippingQuoteQuery.isCalculating;
  const shippingFeeError = shippingQuoteQuery.error ? getApiError(shippingQuoteQuery.error) : null;

  useEffect(() => {
    if (!token) return;

    let active = true;
    retryWithRefreshedSession(token, (validToken) => checkoutService.getAddresses(validToken))
      .then((data) => {
        if (!active) return;
        setAddresses(data);
        const defaultAddress = data.find((address) => address.isDefault) ?? data[0];
        if (defaultAddress) {
          setSelectedAddressId(defaultAddress.id);
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setAddressesLoadedForToken(token);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const updateNewAddress = (field: keyof NewShippingAddress, value: string) => {
    setNewAddress((current) => ({ ...current, [field]: value }));
  };

  const submitCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!pendingPaymentOrderId) {
      if (cartItems.length === 0) {
        setError('Giỏ hàng đang trống.');
        return;
      }
      if (!useNewAddress && !selectedAddressId) {
        setError('Vui lòng chọn địa chỉ nhận hàng.');
        return;
      }
      const requiredAddressFields = [
        newAddress.recipientName,
        newAddress.phone,
        newAddress.province,
        newAddress.district,
        newAddress.ward,
        newAddress.streetAddress,
      ];
      if (useNewAddress && requiredAddressFields.some((value) => !value.trim())) {
        setError('Vui lòng nhập đầy đủ thông tin địa chỉ nhận hàng.');
        return;
      }
      if (useNewAddress && (!newAddress.provinceCode || !newAddress.districtCode || !newAddress.wardCode)) {
        setError('Vui lòng chọn đầy đủ Tỉnh/Thành phố, Quận/Huyện và Phường/Xã.');
        return;
      }
      if (!shippingQuote) {
        setError('Vui lòng chờ tính phí giao hàng trước khi đặt hàng.');
        return;
      }
    }

    if (!token) {
      setError('Vui lòng đăng nhập để đặt hàng bằng giỏ hàng của tài khoản.');
      return;
    }

    setIsSubmitting(true);
    let createdOrderId = pendingPaymentOrderId;
    let checkoutResponse: CheckoutResponse | null = null;
    const paymentTab = paymentMethod === 'VNPAY' ? window.open('about:blank', '_blank') : null;
    try {
      let orderId = pendingPaymentOrderId;
      if (!orderId) {
        const payload: CheckoutRequest = {
          addressId: useNewAddress ? null : selectedAddressId,
          shippingAddress: useNewAddress ? {
            receiverName: newAddress.recipientName.trim(),
            receiverPhone: newAddress.phone.trim(),
            province: newAddress.province.trim(),
            provinceCode: newAddress.provinceCode!,
            district: newAddress.district.trim(),
            districtCode: newAddress.districtCode!,
            ward: newAddress.ward.trim(),
            wardCode: newAddress.wardCode!,
            addressLine: newAddress.streetAddress.trim(),
          } : null,
          note: notes.trim() || null,
        };

        checkoutResponse = await retryWithRefreshedSession(token, (validToken) => checkoutService.checkout(validToken, payload));
        orderId = checkoutResponse.id || checkoutResponse.orderId || null;
        if (!orderId) {
          throw new Error('API đặt hàng không trả về mã đơn hàng.');
        }
        createdOrderId = orderId;
        setPendingPaymentOrderId(orderId);
        // The backend clears its cart when it creates the order.
        notifyCartUpdated();
      }

      const paymentOrderId = orderId;
      if (!paymentOrderId) throw new Error('API đặt hàng không trả về mã đơn hàng.');
      const payment = await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.initiatePayment(validToken, paymentOrderId, paymentMethod));

      if (paymentMethod === 'VNPAY') {
        if (!payment.paymentUrl) {
          throw new Error('API thanh toán không trả về liên kết thanh toán.');
        }
        setPendingPaymentOrderId(null);
        notifyCartUpdated();
        const paymentTabOpened = Boolean(paymentTab && !paymentTab.closed);
        if (paymentTabOpened && paymentTab) {
          paymentTab.location.href = payment.paymentUrl;
        }
        navigate(`/checkout/result?orderId=${encodeURIComponent(paymentOrderId)}`, {
          replace: true,
          state: {
            checkoutResponse: checkoutResponse ?? undefined,
            paymentNotice: paymentTabOpened
              ? undefined
              : 'Trình duyệt đã chặn tab thanh toán. Đơn hàng đã được tạo; bạn có thể xem đơn để thử thanh toán lại.',
          },
        });
        return;
      }

      setPendingPaymentOrderId(null);
      notifyCartUpdated();
      navigate(`/checkout/result?orderId=${encodeURIComponent(paymentOrderId)}`, {
        replace: true,
        state: { checkoutResponse: checkoutResponse ?? undefined },
      });
    } catch (requestError: unknown) {
      const message = axios.isAxiosError(requestError)
        ? getInactiveProductCartError(requestError, cartItems.find((item) => item.productName)?.productName) ?? getApiError(requestError)
        : requestError instanceof Error
          ? requestError.message
          : getApiError(requestError);
      if (paymentTab && !paymentTab.closed) paymentTab.close();
      if (createdOrderId) {
        navigate(`/checkout/result?orderId=${encodeURIComponent(createdOrderId)}`, {
          replace: true,
          state: {
            checkoutResponse: checkoutResponse ?? undefined,
            paymentNotice: `Chưa khởi tạo được thanh toán: ${message}`,
          },
        });
        return;
      }
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };
  if (requiresLoginToCheckout) {
    return (
      <main className="flex min-h-[calc(100vh-7rem)] items-center justify-center bg-[#f5f7fb] px-4 py-12 text-slate-900">
        <section className="max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <PackageCheck className="mx-auto h-12 w-12 text-blue-600" />
          <h1 className="mt-4 text-xl font-extrabold">Đăng nhập để hoàn tất đơn hàng</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Đăng nhập để tải giỏ hàng tài khoản và tiếp tục đặt hàng.</p>
          <Link to="/login?returnUrl=%2Fcheckout" className="mt-5 inline-flex h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white">
            Đăng nhập
          </Link>
        </section>
      </main>
    );
  }

  if (isLoadingCart) {
    return <main className="min-h-[calc(100vh-7rem)] animate-pulse bg-[#f5f7fb] p-8"><div className="mx-auto h-96 max-w-5xl rounded-2xl bg-white" /></main>;
  }

  if (cartItems.length === 0) {
    return (
      <main className="min-h-[calc(100vh-7rem)] bg-[#f5f7fb] px-4 py-12 text-slate-900">
        <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <PackageCheck className="mx-auto h-12 w-12 text-blue-600" />
          <h1 className="mt-4 text-xl font-bold">Chưa có sản phẩm để thanh toán</h1>
          {visibleError && <p role="alert" className="mt-3 text-sm text-red-700">{visibleError}</p>}
          <p className="mt-2 text-sm text-slate-500">Hãy thêm sản phẩm vào giỏ hàng trước khi tiếp tục.</p>
          <Link to="/cart" className="mt-5 inline-flex h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white">
            Về giỏ hàng
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-8 pb-12 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6">
          <Link to="/cart" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600">
            <ArrowLeft className="h-4 w-4" />
            Quay lại giỏ hàng
          </Link>
          <h1 className="mt-3 text-2xl font-extrabold">Đặt hàng & Thanh toán</h1>
        </div>

        {visibleError && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {visibleError}
          </div>
        )}

        <form onSubmit={submitCheckout} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <CheckoutAddressSection
          isLoadingAddresses={isLoadingAddresses}
          addresses={addresses}
          useNewAddress={useNewAddress}
          selectedAddressId={selectedAddressId}
          setSelectedAddressId={setSelectedAddressId}
          setUseNewAddress={setUseNewAddress}
          newAddress={newAddress}
          updateNewAddress={updateNewAddress}
          setNewAddress={setNewAddress}
          isCalculatingShipping={isCalculatingShipping}
          shippingQuote={shippingQuote}
          shippingFeeError={shippingFeeError}
        />

            <CheckoutPaymentSection
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
        />

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

              <label className="text-sm font-medium">
                Ghi chú đơn hàng (tùy chọn)
                <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                <span className="mt-1 block text-xs font-normal text-slate-400">Khách hàng ở HN muốn giao hỏa tốc trong 2h hãy ghi chú vào đây.</span>
              </label>
            </section>
          </div>

          <CheckoutSummary
          cartItems={cartItems}
          shippingQuote={shippingQuote}
          subtotal={subtotal}
          isCalculatingShipping={isCalculatingShipping}
          isLoadingAddresses={isLoadingAddresses}
          isLoadingCart={isLoadingCart}
          isSubmitting={isSubmitting}
          pendingPaymentOrderId={pendingPaymentOrderId}
        />
        </form>

        <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
          <Truck className="h-4 w-4 text-blue-600" />
          Đơn hàng sẽ được giao đến địa chỉ bạn đã chọn.
        </div>
      </div>
    </main>
  );
}
