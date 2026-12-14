import { formatCurrency, formatDate, paymentMethodLabel, paymentStatusLabel, paymentStatusStyles, getApiError } from './myOrdersHelpers';
import { getCurrentAccessToken } from '../../../shared/auth/authSession';
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Clock3,
  PackageCheck,
  RefreshCw,
  Search,
  ShoppingBag,
} from 'lucide-react';
import {
  checkoutService,
  type OrderDetailsResponse,
  type PaymentMethod,
  type PaymentOrderResponse,
} from '../../../shared/api/endpoints/checkoutApi';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { AccountSidebar } from '../../../shared/layouts/AccountSidebar';
import { formatPaymentCountdown, getPaymentTimeRemainingSeconds, isPaymentPending } from './paymentCountdown';

export function MyOrdersPage() {
  const location = useLocation();
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState<OrderDetailsResponse[]>([]);
  const [paymentsByOrder, setPaymentsByOrder] = useState<Record<string, PaymentOrderResponse | null>>({});
  const [paymentLookupErrors, setPaymentLookupErrors] = useState<Record<string, string>>({});
  const [loadedKey, setLoadedKey] = useState('');
  const [loadedPaymentLookupKey, setLoadedPaymentLookupKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [pendingActionOrderId, setPendingActionOrderId] = useState<string | null>(null);
  const [pendingActionErrors, setPendingActionErrors] = useState<Record<string, string>>({});
  const [now, setNow] = useState(0);
  const token = getCurrentAccessToken() || '';
  const requestKey = `${token}:${reloadVersion}`;
  const isLoading = loadedKey !== requestKey;
  const orderIdsKey = orders.map((order) => order.id).join('|');
  const paymentLookupRequestKey = `${token}:${orderIdsKey}:${reloadVersion}`;
  const isLoadingPayments = orders.length > 0 && loadedPaymentLookupKey !== paymentLookupRequestKey;
  const hasLoadedPayments = loadedPaymentLookupKey === paymentLookupRequestKey;
  const paymentLookupErrorCount = hasLoadedPayments ? Object.keys(paymentLookupErrors).length : 0;
  const hasActivePaymentCountdown = orders.some((order) =>
    isPaymentPending(order.status) && (getPaymentTimeRemainingSeconds(order.paymentExpiresAt, now) ?? 0) > 0,
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    retryWithRefreshedSession(token, (validToken) => checkoutService.getMyOrders(validToken))
      .then((data) => {
        if (!active) return;
        setOrders(data);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [token, requestKey]);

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
    if (!token || !orders.length) return;
    let active = true;
    const ordersNeedingPaymentInfo = orders.filter((order) =>
      !String(order.paymentMethod ?? '').trim() || !String(order.paymentStatus ?? '').trim(),
    );
    Promise.all(ordersNeedingPaymentInfo.map(async (order) => {
      try {
        const payments = await retryWithRefreshedSession(token, (validToken) =>
          checkoutService.getPaymentByOrderId(validToken, order.id),
        );
        const latestPayment = [...payments].sort((left, right) => {
          const leftDate = Date.parse(left.createdAt ?? '');
          const rightDate = Date.parse(right.createdAt ?? '');
          if (!Number.isFinite(leftDate)) return Number.isFinite(rightDate) ? 1 : 0;
          if (!Number.isFinite(rightDate)) return -1;
          return rightDate - leftDate;
        })[0] ?? null;
        return { orderId: order.id, payment: latestPayment, error: null };
      } catch (requestError: unknown) {
        return { orderId: order.id, payment: null, error: getApiError(requestError) };
      }
    })).then((results) => {
      if (!active) return;
      const nextPayments: Record<string, PaymentOrderResponse | null> = {};
      const nextErrors: Record<string, string> = {};
      results.forEach((result) => {
        nextPayments[result.orderId] = result.payment;
        if (result.error) nextErrors[result.orderId] = result.error;
      });
      setPaymentsByOrder(nextPayments);
      setPaymentLookupErrors(nextErrors);
      setLoadedPaymentLookupKey(paymentLookupRequestKey);
    });

    return () => {
      active = false;
    };
  }, [token, orders, paymentLookupRequestKey]);

  const visibleOrders = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    if (!normalizedSearch) return orders;
    return orders.filter((order) => order.orderCode?.toLocaleLowerCase().includes(normalizedSearch));
  }, [orders, search]);

  const initiateOrderPayment = async (orderId: string, method: PaymentMethod) => {
    const paymentTab = method === 'VNPAY' ? window.open('about:blank', '_blank') : null;
    setPendingActionOrderId(orderId);
    setPendingActionErrors((current) => ({ ...current, [orderId]: '' }));
    try {
      const payment = await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.initiatePayment(validToken, orderId, method),
      );
      if (method === 'VNPAY') {
        if (!payment.paymentUrl) throw new Error('API thanh toán không trả về liên kết VNPay.');
        if (paymentTab && !paymentTab.closed) {
          paymentTab.location.href = payment.paymentUrl;
        } else {
          setPendingActionErrors((current) => ({
            ...current,
            [orderId]: 'Trình duyệt đã chặn tab thanh toán. Hãy cho phép cửa sổ bật lên rồi thử lại.',
          }));
        }
      }
      setReloadVersion((version) => version + 1);
    } catch (requestError: unknown) {
      if (paymentTab && !paymentTab.closed) paymentTab.close();
      setPendingActionErrors((current) => ({ ...current, [orderId]: getApiError(requestError) }));
    } finally {
      setPendingActionOrderId(null);
    }
  };

  const cancelPendingOrder = async (orderId: string) => {
    if (!window.confirm('Bạn có chắc muốn hủy đơn hàng này?')) return;
    setPendingActionOrderId(orderId);
    setPendingActionErrors((current) => ({ ...current, [orderId]: '' }));
    try {
      await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.cancelOrder(validToken, orderId, 'Khách hàng yêu cầu hủy đơn hàng.'),
      );
      setReloadVersion((version) => version + 1);
    } catch (requestError: unknown) {
      setPendingActionErrors((current) => ({ ...current, [orderId]: getApiError(requestError) }));
    } finally {
      setPendingActionOrderId(null);
    }
  };

  if (!token) {
    const returnUrl = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?returnUrl=${encodeURIComponent(returnUrl)}`} replace />;
  }

  return (
    <main className="min-h-[calc(100vh-7rem)] bg-slate-50/70 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto grid w-full max-w-[1320px] items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <AccountSidebar />
        <div className="min-w-0">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Tài khoản của bạn</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-[28px]">Đơn hàng của tôi</h1>
            <p className="mt-1.5 text-sm text-slate-500">Xem lại các đơn hàng và thông tin thanh toán của bạn.</p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm theo mã đơn hàng"
              aria-label="Tìm theo mã đơn hàng"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm shadow-sm outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>
        </div>

        {error && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {paymentLookupErrorCount > 0 && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Không tải được thông tin thanh toán của {paymentLookupErrorCount} đơn hàng. Hãy mở chi tiết đơn để xem lại giao dịch.</span>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4" aria-label="Đang tải đơn hàng">
            {[1, 2].map((item) => <div key={item} className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}
          </div>
        ) : visibleOrders.length === 0 ? (
          <section className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              {error ? <ClipboardList className="h-8 w-8" /> : <ShoppingBag className="h-8 w-8" />}
            </div>
            <h2 className="mt-4 text-lg font-bold">{error ? 'Chưa thể hiển thị đơn hàng' : 'Chưa có đơn hàng phù hợp'}</h2>
            <p className="mt-2 text-sm text-slate-500">
              {error ? 'Kiểm tra kết nối rồi tải lại trang.' : 'Các đơn hàng của bạn sẽ xuất hiện tại đây sau khi đặt mua.'}
            </p>
            <Link to="/" className="mt-5 inline-flex h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700">
              Khám phá sản phẩm
            </Link>
          </section>
        ) : (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500" aria-live="polite">
                Có <strong className="text-slate-800">{visibleOrders.length}</strong> đơn hàng
              </p>
            </div>
            {visibleOrders.map((order) => {
              const items = order.items ?? [];
              const paymentSeconds = getPaymentTimeRemainingSeconds(order.paymentExpiresAt, now);
              const isPendingPayment = isPaymentPending(order.status) && paymentSeconds !== null && paymentSeconds > 0;
              const payment = paymentsByOrder[order.id];
              const paymentStatus = payment?.status ?? payment?.payment?.status ?? order.paymentStatus;
              const paymentMethod = payment?.method ?? payment?.paymentMethod ?? order.paymentMethod;
              const paymentMethodText = paymentLookupErrors[order.id] && !payment && !order.paymentMethod
                ? 'Không tải được phương thức'
                : isLoadingPayments && !order.paymentMethod
                  ? 'Đang tải phương thức...'
                  : hasLoadedPayments && !payment && !order.paymentMethod && !paymentLookupErrors[order.id]
                    ? 'Chưa có giao dịch'
                    : paymentMethodLabel(paymentMethod, payment?.provider);
              return (
                <article key={order.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <p className="text-sm font-bold text-slate-900">
                        Đơn hàng <span className="text-blue-700">#{order.orderCode || order.id}</span>
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        title={paymentLookupErrors[order.id]}
                        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
                          paymentLookupErrors[order.id] && !payment && !order.paymentMethod
                            ? 'bg-amber-50 text-amber-800 ring-amber-200'
                            : 'bg-blue-50 text-blue-700 ring-blue-200'
                        }`}
                      >
                        <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                        {paymentMethodText}
                      </span>
                      {paymentStatus !== undefined && paymentStatus !== null && (
                        <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${paymentStatusStyles[String(paymentStatus).trim().toUpperCase()] ?? 'bg-slate-100 text-slate-700 ring-slate-200'}`}>
                          {paymentStatusLabel(paymentStatus)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 px-5">
                    {items.length > 0 ? items.slice(0, 3).map((item, index) => (
                      <div key={item.id ?? item.sku ?? index} className="flex items-center gap-3 py-4">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt="" className="h-14 w-14 rounded-lg border border-slate-100 object-contain p-1" />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <PackageCheck className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-semibold text-slate-800">{item.productName || item.name || 'Sản phẩm'}</p>
                          <p className="mt-1 text-xs text-slate-500">{item.sku ? `SKU: ${item.sku} · ` : ''}Số lượng: {item.quantity ?? '—'}</p>
                        </div>
                        <strong className="shrink-0 text-sm text-slate-700">{formatCurrency(item.lineTotal ?? (item.unitPrice !== undefined && item.quantity !== undefined ? item.unitPrice * item.quantity : undefined))}</strong>
                      </div>
                    )) : (
                      <p className="py-5 text-sm text-slate-500">Chi tiết sản phẩm chưa có.</p>
                    )}
                    {items.length > 3 && <p className="pb-3 text-xs text-slate-500">và {items.length - 3} sản phẩm khác</p>}
                  </div>

                  {isPendingPayment && (
                    <div className="border-t border-amber-100 bg-amber-50/70 px-5 py-4">
                      <p aria-live="off" className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                        <Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Vui lòng thanh toán trong {formatPaymentCountdown(paymentSeconds)}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={pendingActionOrderId !== null}
                          onClick={() => void initiateOrderPayment(order.id, 'VNPAY')}
                          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {pendingActionOrderId === order.id && <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />}
                          Thanh toán ngay (VNPAY)
                        </button>
                        <button
                          type="button"
                          disabled={pendingActionOrderId !== null}
                          onClick={() => void initiateOrderPayment(order.id, 'COD')}
                          className="min-h-10 rounded-xl border border-blue-200 bg-white px-4 text-sm font-bold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Đổi sang COD
                        </button>
                        <button
                          type="button"
                          disabled={pendingActionOrderId !== null}
                          onClick={() => void cancelPendingOrder(order.id)}
                          className="min-h-10 rounded-xl border border-red-200 bg-white px-4 text-sm font-bold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Hủy đơn
                        </button>
                      </div>
                      {pendingActionErrors[order.id] && (
                        <p role="alert" className="mt-3 text-sm text-red-700">{pendingActionErrors[order.id]}</p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-slate-600">
                      Tổng tiền <strong className="ml-2 text-lg font-extrabold text-red-600">{formatCurrency(order.grandTotal)}</strong>
                    </p>
                    <Link to={`/profile/orders/${encodeURIComponent(order.id)}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-blue-600 px-4 text-sm font-bold text-blue-700 transition hover:bg-blue-50">
                      Xem đơn hàng
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        )}
        </div>
      </div>
    </main>
  );
}
