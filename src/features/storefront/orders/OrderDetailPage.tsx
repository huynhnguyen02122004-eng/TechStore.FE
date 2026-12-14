import { OrderShipmentSection } from './components/OrderShipmentSection';
import { OrderItemsSection } from './components/OrderItemsSection';
import { OrderAddressSection } from './components/OrderAddressSection';
import { OrderPaymentsSection } from './components/OrderPaymentsSection';
import { OrderSummarySection } from './components/OrderSummarySection';
import { CustomerOrderCancelDialog } from './components/CustomerOrderCancelDialog';
import { formatDate, errorMessage, isNotFound, getShipmentHistoryDate } from "./orderDetailHelpers";
import { getCurrentAccessToken } from '../../../shared/auth/authSession';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CalendarDays, Clock3, RefreshCw } from "lucide-react";
import {
  checkoutService,
  type OrderDetailsResponse,
  type PaymentOrderResponse,
  type ShipmentDetailsResponse,
} from '../../../shared/api/endpoints/checkoutApi';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { getOrderStatusKey, getOrderStatusLabel, getOrderStatusStyle } from "../../../shared/utils/statusMapper";
import { canRequestReturn } from '../../returns';
import { formatPaymentCountdown, getPaymentTimeRemainingSeconds, isPaymentPending } from './paymentCountdown';

export function OrderDetailPage() {
  const { orderId = '' } = useParams();
  const location = useLocation();
  const token = getCurrentAccessToken() || '';
  const [order, setOrder] = useState<OrderDetailsResponse | null>(null);
  const [shipment, setShipment] = useState<ShipmentDetailsResponse | null>(null);
  const [payments, setPayments] = useState<PaymentOrderResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [shipmentError, setShipmentError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [loadedPaymentKey, setLoadedPaymentKey] = useState('');
  const [reloadVersion, setReloadVersion] = useState(0);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelledNotice, setCancelledNotice] = useState(false);
  const [paymentAction, setPaymentAction] = useState<'COD' | 'VNPAY' | null>(null);
  const [paymentActionError, setPaymentActionError] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const requestKey = `${orderId}:${reloadVersion}`;
  const isLoading = !order && loadedKey !== requestKey && Boolean(orderId);
  const isLoadingPayments = loadedPaymentKey !== requestKey && Boolean(orderId);
  const pageError = !order ? error || (!orderId ? 'Không tìm thấy mã đơn hàng.' : null) : null;
  const paymentNotice = (location.state as { paymentNotice?: string } | null)?.paymentNotice;

  useEffect(() => {
    if (!orderId || !token) return;
    let active = true;

    const orderRequest = retryWithRefreshedSession(token, (validToken) => checkoutService.getOrderById(validToken, orderId));
    const shipmentRequest = retryWithRefreshedSession(token, (validToken) => checkoutService.getShipmentByOrderId(validToken, orderId));
    const paymentRequest = retryWithRefreshedSession(token, (validToken) => checkoutService.getPaymentByOrderId(validToken, orderId));

    paymentRequest
      .then((data) => {
        if (!active) return;
        setPayments(data);
        setPaymentError(null);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setPayments([]);
        setPaymentError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoadedPaymentKey(requestKey);
      });

    Promise.allSettled([orderRequest, shipmentRequest])
      .then(([orderResult, shipmentResult]) => {
        if (!active) return;
        if (orderResult.status === 'rejected') {
          setError(errorMessage(orderResult.reason));
          return;
        }

        setOrder(orderResult.value);
        setError(null);
        if (shipmentResult.status === 'fulfilled') {
          setShipment(shipmentResult.value);
          setShipmentError(null);
        } else if (isNotFound(shipmentResult.reason)) {
          setShipment(null);
          setShipmentError(null);
        } else {
          setShipment(null);
          setShipmentError(errorMessage(shipmentResult.reason));
        }
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [orderId, token, requestKey]);

  const normalizedOrderStatus = getOrderStatusKey(order?.status);
  const paymentSeconds = getPaymentTimeRemainingSeconds(order?.paymentExpiresAt, now);
  const isPendingPaymentActive =
    isPaymentPending(order?.status) && paymentSeconds !== null && paymentSeconds > 0;
  const canCancel = ['PENDINGPAYMENT', 'CONFIRMED'].includes(normalizedOrderStatus);
  const hasActivePaymentCountdown = Boolean(isPendingPaymentActive);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => setNow(Date.now()));
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    if (!hasActivePaymentCountdown) return;
    const intervalId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, [hasActivePaymentCountdown]);

  useEffect(() => {
    const refreshOrderOnFocus = () => {
      setError(null);
      setReloadVersion((version) => version + 1);
    };
    window.addEventListener('focus', refreshOrderOnFocus);
    return () => window.removeEventListener('focus', refreshOrderOnFocus);
  }, []);

  const sortedHistory = useMemo(
    () =>
      [...(shipment?.statusHistories ?? [])].sort((a, b) => {
        const aTime = new Date(getShipmentHistoryDate(a) ?? 0).getTime();
        const bTime = new Date(getShipmentHistoryDate(b) ?? 0).getTime();
        return aTime - bTime;
      }),
    [shipment?.statusHistories],
  );

  const submitCancellation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const reason = cancelReason.trim();
    if (!reason) {
      setCancelError('Vui lòng nhập lý do hủy đơn hàng.');
      return;
    }

    setCancelling(true);
    setCancelError(null);
    try {
      await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.cancelOrder(validToken, orderId, reason),
      );
      setOrder((current) => current ? { ...current, status: 'CANCELLED', cancelReason: reason } : current);
      setShowCancelDialog(false);
      setCancelReason('');
      setCancelledNotice(true);
    } catch (requestError: unknown) {
      setCancelError(errorMessage(requestError));
    } finally {
      setCancelling(false);
    }
  };

  const initiateOrderPayment = async (method: 'COD' | 'VNPAY') => {
    const paymentTab = method === 'VNPAY' ? window.open('about:blank', '_blank') : null;
    setPaymentAction(method);
    setPaymentActionError(null);
    try {
      const payment = await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.initiatePayment(validToken, orderId, method),
      );
      if (method === 'VNPAY') {
        if (!payment.paymentUrl) throw new Error('API thanh toán không trả về liên kết VNPay.');
        if (paymentTab && !paymentTab.closed) {
          paymentTab.location.href = payment.paymentUrl;
        } else {
          setPaymentActionError('Trình duyệt đã chặn tab thanh toán. Hãy cho phép cửa sổ bật lên rồi thử lại.');
        }
      }
      setReloadVersion((version) => version + 1);
    } catch (requestError: unknown) {
      if (paymentTab && !paymentTab.closed) paymentTab.close();
      setPaymentActionError(errorMessage(requestError));
    } finally {
      setPaymentAction(null);
    }
  };

  if (!token) {
    const returnUrl = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?returnUrl=${encodeURIComponent(returnUrl)}`} replace />;
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#f5f7fb] px-4 py-10">
        <div className="mx-auto max-w-6xl animate-pulse space-y-5">
          <div className="h-8 w-56 rounded bg-slate-200" />
          <div className="h-36 rounded-2xl bg-white" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="h-96 rounded-2xl bg-white" />
            <div className="h-72 rounded-2xl bg-white" />
          </div>
        </div>
      </main>
    );
  }

  if (pageError || !order) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f5f7fb] px-4 py-10">
        <section className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
          <h1 className="mt-4 text-xl font-bold">Không thể tải chi tiết đơn hàng</h1>
          <p role="alert" className="mt-2 text-sm leading-6 text-slate-500">{pageError ?? 'Không có dữ liệu đơn hàng.'}</p>
          {orderId && token && (
            <button type="button" onClick={() => setReloadVersion((version) => version + 1)} className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <RefreshCw className="h-4 w-4" />
              Thử lại
            </button>
          )}
          <Link to="/profile/orders" className="mt-5 inline-flex h-10 items-center rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700">
            Quay lại danh sách
          </Link>
        </section>
      </main>
    );
  }

  const address = order.shippingAddress;
  const addressText = typeof address === 'string'
    ? address
    : address
      ? `${address.streetAddress}, ${address.ward}, ${address.district}, ${address.province}`
      : null;
  const items = order.items ?? [];

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-8 pb-12 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link to="/profile/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900">
          <ArrowLeft className="h-4 w-4" />
          Danh sách đơn hàng
        </Link>

        {cancelledNotice && (
          <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Đơn hàng đã được hủy.
          </p>
        )}

        <section className="mt-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">Chi tiết đơn hàng</p>
            <h1 className="mt-1 break-all text-xl font-extrabold sm:text-2xl">#{order.orderCode || order.id}</h1>
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
              <CalendarDays className="h-4 w-4" />
              Đặt ngày {formatDate(order.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${getOrderStatusStyle(order.status)}`}>
              {getOrderStatusLabel(order.status)}
            </span>
            {canCancel && !isPendingPaymentActive && (
              <button type="button" onClick={() => { setCancelError(null); setShowCancelDialog(true); }} className="h-10 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-600 transition hover:bg-red-50">
                Hủy đơn hàng
              </button>
            )}
            {canRequestReturn(order.status) && (
              <Link to={`/orders/${orderId}/returns/create`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Yêu cầu trả hàng
              </Link>
            )}
          </div>
        </section>

        {paymentNotice && (
          <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {paymentNotice}
          </p>
        )}

        {isPendingPaymentActive && (
          <section aria-labelledby="pending-payment-title" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
            <div className="flex items-start gap-3">
              <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h2 id="pending-payment-title" className="font-bold text-amber-950">Đang chờ thanh toán</h2>
                <p aria-live="off" className="mt-1 text-sm text-amber-800">
                  Vui lòng thanh toán trong <strong className="tabular-nums">{formatPaymentCountdown(paymentSeconds)}</strong>
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={paymentAction !== null}
                    onClick={() => void initiateOrderPayment('VNPAY')}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {paymentAction === 'VNPAY' && <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    Thanh toán lại (VNPAY)
                  </button>
                  <button
                    type="button"
                    disabled={paymentAction !== null}
                    onClick={() => void initiateOrderPayment('COD')}
                    className="min-h-10 rounded-xl border border-blue-200 bg-white px-4 text-sm font-bold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {paymentAction === 'COD' ? 'Đang cập nhật...' : 'Đổi sang COD'}
                  </button>
                  <button
                    type="button"
                    disabled={paymentAction !== null}
                    onClick={() => { setCancelError(null); setShowCancelDialog(true); }}
                    className="min-h-10 rounded-xl border border-red-200 bg-white px-4 text-sm font-bold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Hủy đơn
                  </button>
                </div>
                {paymentActionError && <p role="alert" className="mt-3 text-sm text-red-700">{paymentActionError}</p>}
              </div>
            </div>
          </section>
        )}

        {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-5">
            <OrderShipmentSection
          shipmentError={shipmentError}
          shipment={shipment}
          sortedHistory={sortedHistory}
        />

            <OrderItemsSection
          items={items}
        />
          </div>

          <aside className="space-y-5">
            <OrderAddressSection
          address={address}
          addressText={addressText}
        />

            <OrderPaymentsSection
          paymentError={paymentError}
          isLoadingPayments={isLoadingPayments}
          payments={payments}
          order={order}
        />

            <OrderSummarySection
          order={order}
          normalizedOrderStatus={normalizedOrderStatus}
        />
          </aside>
        </div>
      </div>

      {showCancelDialog && (
        <CustomerOrderCancelDialog
          order={order}
          cancelling={cancelling}
          setShowCancelDialog={setShowCancelDialog}
          submitCancellation={submitCancellation}
          cancelReason={cancelReason}
          setCancelReason={setCancelReason}
          cancelError={cancelError}
        />
      )}
    </main>
  );
}
