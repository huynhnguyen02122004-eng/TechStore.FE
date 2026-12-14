import { OrderShipmentsPanel } from './components/OrderShipmentsPanel';
import { OrderPaymentsPanel } from './components/OrderPaymentsPanel';
import { OrderTotalsPanel } from './components/OrderTotalsPanel';
import { OrderHistoryPanel } from './components/OrderHistoryPanel';
import { OrderItemsPanel } from './components/OrderItemsPanel';
import { useOrderStatusForm } from './hooks/useOrderStatusForm';
import { useOrderCancellation } from './hooks/useOrderCancellation';
import { useAdminOrderDetail } from './hooks/useAdminOrderDetail';
import { OrderStatusDialog } from './components/OrderStatusDialog';
import { OrderCancelDialog } from './components/OrderCancelDialog';
import { useOrderPaymentLog } from './hooks/useOrderPaymentLog';
import { OrderPaymentLogDialog } from './components/OrderPaymentLogDialog';
import {
  PAGE_SIZE,
  statusOptions,
  normalizeOrderStatus,
  statusLabel,
  canCancelOrder,
  isPaymentPaid,
  isPaymentPending,
  isCodPayment,
  formatCurrency,
  formatDate,
  getApiError,
  customerName,
  addressText,
} from './orderHelpers';
import { getCurrentAccessToken } from '../../../shared/auth/authSession';
import { useStaffAccess } from '../../../shared/auth/useStaffAccess';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  MapPin,
  RefreshCw,
  Search,
  Truck,
  UserRound,
  X,
} from 'lucide-react';
import {
  checkoutService,
  type OrderDetailsResponse,
} from '../../../shared/api/endpoints/checkoutApi';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { getOrderStatusStyle } from '../../../shared/utils/statusMapper';

export function OrderManagementPage() {
  const { canManage } = useStaffAccess();
  const token = getCurrentAccessToken() || '';
  const { id: routeOrderId } = useParams();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderDetailsResponse[]>([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [pageIndex, setPageIndex] = useState(1);
  const [detailTarget, setDetailTarget] = useState<OrderDetailsResponse | null>(null);
  const {
    isLoadingDetail, detailError, orderPayments, setOrderPayments, isLoadingOrderPayments,
    setIsLoadingOrderPayments, orderPaymentsError, setOrderPaymentsError,
    orderShipments, setOrderShipments, isLoadingOrderShipments, setIsLoadingOrderShipments,
    orderShipmentsError, setOrderShipmentsError,
  } = useAdminOrderDetail(token, detailTarget?.id, canManage, setDetailTarget);
  const [isConfirmingCod, setIsConfirmingCod] = useState(false);
  const [codError, setCodError] = useState<string | null>(null);
  const { paymentLogTarget, setPaymentLogTarget, paymentLogError, isLoadingPaymentLog, openPaymentLog, closePaymentLog } = useOrderPaymentLog(token);
  const [reloadVersion, setReloadVersion] = useState(0);
  const reloadOrders = () => { setPageIndex(1); setReloadVersion((version) => version + 1); };
  const {
    statusTarget, setStatusTarget, nextStatus, setNextStatus, statusNote, setStatusNote,
    isUpdating, statusError, getAllowedTransitions, openStatusForm, updateStatus,
  } = useOrderStatusForm(token, canManage, orderPayments, (statusTarget, updatedOrder, nextStatus) => {
      setOrders((current) =>
        current.map((order) =>
          order.id === statusTarget.id ? { ...order, ...updatedOrder, status: updatedOrder.status ?? nextStatus } : order,
        ),
      );
      setDetailTarget((current) => current?.id === statusTarget.id
        ? { ...current, ...updatedOrder, status: updatedOrder.status ?? nextStatus }
        : current);
  }, reloadOrders, setNotice);
  const {
    cancelTarget, setCancelTarget, cancelReason, setCancelReason, cancelError, setCancelError, isCancelling, cancelOrder,
  } = useOrderCancellation(token, (cancelTarget, reason) => {
      setOrders((current) => current.map((order) =>
        order.id === cancelTarget.id ? { ...order, status: 'Cancelled', cancelReason: reason } : order,
      ));
      setDetailTarget((current) => current?.id === cancelTarget.id
        ? { ...current, status: 'Cancelled', cancelReason: reason }
        : current);
  }, reloadOrders, setNotice);
  const loadKey = `${status}:${reloadVersion}`;
  const isLoading = loadedKey !== loadKey;

  useEffect(() => {
    let active = true;
    retryWithRefreshedSession(token, (validToken) => checkoutService.getAllOrders(validToken, status || undefined))
      .then((data) => {
        if (!active) return;
        setOrders(data);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setLoadedKey(loadKey);
      });
    return () => {
      active = false;
    };
  }, [token, status, loadKey, reloadVersion]);

  const detailStatusKey = normalizeOrderStatus(detailTarget?.status);
  const pendingCodPayment = orderPayments.find((payment) => isCodPayment(payment) && isPaymentPending(payment));
  const hasPaidPayment = orderPayments.some(isPaymentPaid);
  const activeShipment = orderShipments.some(
    (shipment) => !['DELIVERED', 'RETURNED', 'CANCELLED'].includes(normalizeOrderStatus(shipment.status)),
  );
  const canCreateShipment = Boolean(
    detailTarget &&
    ['CONFIRMED', 'PACKING', 'READYTOSHIP'].includes(detailStatusKey) &&
    !isLoadingOrderShipments &&
    !orderShipmentsError &&
    !activeShipment,
  );
  const isPreparationStage = ['PENDINGPAYMENT', 'CONFIRMED', 'PACKING', 'READYTOSHIP'].includes(detailStatusKey);
  const showAdminActions = canManage ? isPreparationStage || detailStatusKey === 'DELIVERED' : canCreateShipment || detailStatusKey === 'CONFIRMED';
  const detailTransitions = detailTarget
    ? getAllowedTransitions(detailTarget.status).filter((transition) =>
        transition.value !== 'Completed' || (
          detailStatusKey === 'DELIVERED' &&
          hasPaidPayment &&
          !pendingCodPayment &&
          !isLoadingOrderPayments &&
          !orderPaymentsError
        ),
      )
    : [];
  const showCodConfirmation = Boolean(
    canManage && detailTarget &&
    detailStatusKey === 'DELIVERED' &&
    pendingCodPayment?.id &&
    !isLoadingOrderPayments &&
    !orderPaymentsError,
  );
  const showShipmentPanel = Boolean(
    detailTarget &&
    (orderShipments.length > 0 || orderShipmentsError || ['SHIPPED', 'DELIVERYFAILED', 'RETURNING', 'RETURNED'].includes(detailStatusKey)),
  );

  useEffect(() => {
    if (!routeOrderId) return;
    setOrderPayments([]);
    setOrderPaymentsError(null);
    setIsLoadingOrderPayments(true);
    setOrderShipments([]);
    setOrderShipmentsError(null);
    setIsLoadingOrderShipments(true);
    setDetailTarget({ id: routeOrderId });
  }, [routeOrderId, setOrderPayments, setOrderPaymentsError, setIsLoadingOrderPayments, setOrderShipments, setOrderShipmentsError, setIsLoadingOrderShipments]);

  const openOrderDetail = (order: OrderDetailsResponse) => {
    setOrderPayments([]);
    setOrderPaymentsError(null);
    setIsLoadingOrderPayments(true);
    setOrderShipments([]);
    setOrderShipmentsError(null);
    setIsLoadingOrderShipments(true);
    setCodError(null);
    setPaymentLogTarget(null);
    setDetailTarget(order);
  };

  const closeOrderDetail = () => {
    setDetailTarget(null);
    if (routeOrderId) navigate('/admin/orders', { replace: true });
  };

  const visibleOrders = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    const filtered = normalizedSearch
      ? orders.filter((order) =>
          (order.orderCode ?? order.id).toLocaleLowerCase().includes(normalizedSearch) ||
          customerName(order).toLocaleLowerCase().includes(normalizedSearch),
        )
      : orders;
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const safePage = Math.min(pageIndex, totalPages);
    return {
      items: filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
      totalCount: filtered.length,
      totalPages,
      safePage,
    };
  }, [orders, search, pageIndex]);

  useEffect(() => {
    setPageIndex(1);
  }, [search, status]);

  const confirmCodCollected = async () => {
    if (!detailTarget || !pendingCodPayment?.id) return;
    const paymentId = pendingCodPayment.id;
    if (!window.confirm(`Xác nhận đã thu tiền COD cho đơn ${detailTarget.orderCode ?? detailTarget.id}?`)) return;
    setIsConfirmingCod(true);
    setCodError(null);
    setNotice(null);
    try {
      const updatedPayment = await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.confirmCodPayment(validToken, paymentId),
      );
      setOrderPayments((current) => current.map((payment) =>
        payment.id === paymentId
          ? { ...payment, ...updatedPayment, status: updatedPayment.status ?? 'Paid' }
          : payment,
      ));
      setNotice(`Đã xác nhận thu tiền COD cho đơn ${detailTarget.orderCode ?? detailTarget.id}.`);
    } catch (requestError: unknown) {
      setCodError(getApiError(requestError));
    } finally {
      setIsConfirmingCod(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-6 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Quản trị hệ thống</p>
            <h1 className="mt-1 text-2xl font-extrabold">Quản lý đơn hàng</h1>
            <p className="mt-1 text-sm text-slate-500">Theo dõi, xem chi tiết và cập nhật trạng thái đơn hàng.</p>
          </div>
          <button
            type="button"
            onClick={() => setReloadVersion((version) => version + 1)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            Tải lại
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold">Danh sách đơn hàng</h2>
                <p className="mt-0.5 text-xs text-slate-500">{visibleOrders.totalCount} đơn hàng</p>
              </div>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <label className="relative block sm:w-64">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Mã đơn hoặc tên khách hàng"
                  aria-label="Tìm đơn hàng"
                  className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                aria-label="Lọc trạng thái đơn hàng"
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
              >
                {statusOptions.map((option) => (
                  <option key={option.value || 'all'} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5" aria-label="Đang tải đơn hàng">
              {[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
            </div>
          ) : visibleOrders.items.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <ClipboardList className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 font-semibold">{error ? 'Chưa thể tải đơn hàng' : 'Không tìm thấy đơn hàng'}</h3>
              <p className="mt-1 text-sm text-slate-500">{error ? 'Kiểm tra kết nối hoặc quyền truy cập.' : 'Thử thay đổi từ khóa hoặc trạng thái.'}</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] border-collapse text-left">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th scope="col" className="px-5 py-3">Mã đơn hàng</th>
                      <th scope="col" className="px-5 py-3">Tên khách hàng</th>
                      <th scope="col" className="px-5 py-3">Ngày đặt</th>
                      <th scope="col" className="px-5 py-3">Tổng giá trị</th>
                      <th scope="col" className="px-5 py-3">Trạng thái</th>
                      <th scope="col" className="px-5 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleOrders.items.map((order) => (
                      <tr key={order.id} className="transition hover:bg-blue-50/40">
                        <td className="px-5 py-4 text-sm font-bold text-blue-700">#{order.orderCode ?? order.id}</td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold">{customerName(order)}</p>
                          {typeof order.shippingAddress === 'object' && (
                            <p className="mt-0.5 text-xs text-slate-500">{order.shippingAddress.phone}</p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                            <CalendarDays className="h-4 w-4 text-slate-400" />
                            {formatDate(order.createdAt)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm font-bold text-red-600">{formatCurrency(order.grandTotal)}</td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${getOrderStatusStyle(order.status)}`}>
                            {statusLabel(order.status)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => openOrderDetail(order)} aria-label={`Xem chi tiết ${order.orderCode ?? order.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">
                              <Eye className="h-4 w-4" />
                              Chi tiết
                            </button>
                            {normalizeOrderStatus(order.status) !== 'DELIVERED' && getAllowedTransitions(order.status).length > 0 && (
                              <button type="button" onClick={() => openStatusForm(order)} aria-label={`Cập nhật trạng thái ${order.orderCode ?? order.id}`} className="inline-flex h-9 items-center rounded-lg border border-blue-200 px-3 text-xs font-bold text-blue-700 hover:bg-blue-50">
                                Cập nhật
                              </button>
                            )}
                            {canManage && canCancelOrder(order.status) && (
                              <button type="button" onClick={() => {
                                setCancelTarget(order);
                                setCancelReason('');
                                setCancelError(null);
                              }} aria-label={`Hủy đơn ${order.orderCode ?? order.id}`} className="inline-flex h-9 items-center rounded-lg border border-red-200 px-3 text-xs font-bold text-red-700 hover:bg-red-50">
                                Hủy đơn
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">Trang {visibleOrders.safePage} / {visibleOrders.totalPages} · {visibleOrders.totalCount} đơn hàng</p>
                <div className="flex gap-2">
                  <button type="button" disabled={visibleOrders.safePage <= 1} onClick={() => setPageIndex((page) => page - 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
                    <ChevronLeft className="h-4 w-4" /> Trước
                  </button>
                  <button type="button" disabled={visibleOrders.safePage >= visibleOrders.totalPages} onClick={() => setPageIndex((page) => page + 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
                    Sau <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {detailTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeOrderDetail();
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="order-detail-title" className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-7">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">Chi tiết đơn hàng</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h2 id="order-detail-title" className="break-all text-lg font-bold text-slate-900 sm:text-xl">
                    Đơn hàng #{detailTarget.orderCode ?? detailTarget.id}
                  </h2>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${getOrderStatusStyle(detailTarget.status)}`}>
                    {statusLabel(detailTarget.status)}
                  </span>
                </div>
                <p className="mt-1 break-all text-xs text-slate-500">
                  ID đơn: {detailTarget.id} <span aria-hidden="true">·</span> Đặt lúc {formatDate(detailTarget.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={closeOrderDetail}
                aria-label="Đóng chi tiết đơn hàng"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>
            {isLoadingDetail ? (
              <div aria-busy="true" role="status" className="space-y-5 overflow-y-auto p-5 sm:p-7">
                <span className="sr-only">Đang tải thông tin chi tiết đơn hàng...</span>
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.85fr)]">
                  <div className="space-y-4">
                    <div className="h-5 w-36 animate-pulse rounded bg-slate-100" />
                    {[0, 1].map((item) => (
                      <div key={item} className="flex gap-4 rounded-2xl border border-slate-100 p-4">
                        <div className="h-16 w-16 animate-pulse rounded-xl bg-slate-100" />
                        <div className="flex-1 space-y-3 py-1">
                          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                          <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-4">
                    <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
                    <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
                  </div>
                </div>
              </div>
            ) : detailError ? (
              <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:m-7">
                <p className="font-semibold">Không tải được chi tiết đơn hàng</p>
                <p className="mt-1">{detailError}</p>
              </div>
            ) : (
              <div className="min-h-0 overflow-y-auto p-4 sm:p-7">
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.85fr)]">
                  <div className="space-y-6">
                    <OrderItemsPanel detailTarget={detailTarget} />

                    <OrderHistoryPanel detailTarget={detailTarget} />
                  </div>

                  <aside className="space-y-4">
                    <OrderTotalsPanel detailTarget={detailTarget} canManage={canManage} />

                    {canManage && <OrderPaymentsPanel orderPayments={orderPayments} isLoadingOrderPayments={isLoadingOrderPayments} orderPaymentsError={orderPaymentsError} openPaymentLog={openPaymentLog} />}

                    {showShipmentPanel && (
                      <OrderShipmentsPanel orderShipments={orderShipments} isLoadingOrderShipments={isLoadingOrderShipments} orderShipmentsError={orderShipmentsError} />
                    )}

                    {showAdminActions && <section aria-labelledby="order-admin-actions-title" className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:p-5">
                      <h3 id="order-admin-actions-title" className="text-sm font-bold text-slate-900">Thao tác đơn hàng</h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {detailTransitions.map((transition) => (
                          <button
                            key={transition.value}
                            type="button"
                            onClick={() => openStatusForm(detailTarget)}
                            className="inline-flex min-h-10 items-center rounded-lg bg-blue-600 px-3.5 text-xs font-bold text-white hover:bg-blue-700"
                          >
                            {transition.value === 'Completed' ? 'Hoàn tất đơn hàng' : transition.label}
                          </button>
                        ))}
                        {canManage && canCancelOrder(detailTarget.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelTarget(detailTarget);
                              setCancelReason('');
                              setCancelError(null);
                            }}
                            className="inline-flex min-h-10 items-center rounded-lg border border-red-200 px-3.5 text-xs font-bold text-red-700 hover:bg-red-50"
                          >
                            Hủy đơn
                          </button>
                        )}
                        {canCreateShipment && (
                          <Link
                            to={`/admin/shipments?orderId=${encodeURIComponent(detailTarget.id)}`}
                            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <Truck className="h-4 w-4" aria-hidden="true" />
                            Tạo vận đơn
                          </Link>
                        )}
                        {showCodConfirmation && (
                          <button
                            type="button"
                            disabled={isConfirmingCod}
                            onClick={() => void confirmCodCollected()}
                            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {isConfirmingCod ? 'Đang xác nhận...' : 'Xác nhận đã thu tiền COD'}
                          </button>
                        )}
                        {detailStatusKey === 'DELIVERED' && isLoadingOrderPayments && (
                          <p role="status" className="w-full text-xs text-slate-500">Đang kiểm tra giao dịch thanh toán...</p>
                        )}
                        {isPreparationStage && isLoadingOrderShipments && (
                          <p role="status" className="w-full text-xs text-slate-500">Đang kiểm tra vận đơn hiện có...</p>
                        )}
                        {detailStatusKey === 'DELIVERED' && !isLoadingOrderPayments && !orderPaymentsError && !pendingCodPayment && !hasPaidPayment && (
                          <p className="w-full text-xs text-amber-800">Chưa thể hoàn tất đơn: chưa có giao dịch thanh toán ở trạng thái đã thanh toán.</p>
                        )}
                      </div>
                      {codError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{codError}</p>}
                    </section>}

                    <section aria-labelledby="order-customer-title" className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                      <h3 id="order-customer-title" className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <UserRound className="h-4 w-4 text-slate-400" aria-hidden="true" /> Khách hàng
                      </h3>
                      <p className="mt-3 font-semibold text-slate-800">{customerName(detailTarget)}</p>
                      {typeof detailTarget.shippingAddress === 'object' && (
                        <p className="mt-1 text-sm text-slate-600">{detailTarget.shippingAddress.phone || 'Chưa có số điện thoại'}</p>
                      )}
                      <p className="mt-2 break-all text-xs text-slate-500">Mã khách hàng: {detailTarget.customerId ?? '—'}</p>
                    </section>

                    <section aria-labelledby="order-address-title" className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                      <h3 id="order-address-title" className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" /> Địa chỉ nhận hàng
                      </h3>
                      <p className="mt-3 text-sm leading-6 text-slate-700">{addressText(detailTarget.shippingAddress)}</p>
                      {typeof detailTarget.shippingAddress === 'object' && (
                        <p className="mt-2 text-xs leading-5 text-slate-500">
                          Mã tỉnh / quận / phường: {detailTarget.shippingAddress.provinceCode || '—'} / {detailTarget.shippingAddress.districtCode || '—'} / {detailTarget.shippingAddress.wardCode || '—'}
                        </p>
                      )}
                    </section>

                    <section aria-labelledby="order-dates-title" className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                      <h3 id="order-dates-title" className="mb-3 text-sm font-bold text-slate-900">Mốc thời gian</h3>
                      <dl className="grid grid-cols-2 gap-x-3 gap-y-4 text-xs">
                        <div><dt className="text-slate-500">Hạn thanh toán</dt><dd className="mt-1 font-medium text-slate-800">{formatDate(detailTarget.paymentExpiresAt)}</dd></div>
                        <div><dt className="text-slate-500">Đã xác nhận</dt><dd className="mt-1 font-medium text-slate-800">{formatDate(detailTarget.confirmedAt)}</dd></div>
                        <div><dt className="text-slate-500">Hoàn thành</dt><dd className="mt-1 font-medium text-slate-800">{formatDate(detailTarget.completedAt)}</dd></div>
                        <div><dt className="text-slate-500">Đã hủy</dt><dd className="mt-1 font-medium text-slate-800">{formatDate(detailTarget.cancelledAt)}</dd></div>
                        <div className="col-span-2 border-t border-slate-100 pt-3"><dt className="text-slate-500">Cập nhật lần cuối</dt><dd className="mt-1 font-medium text-slate-800">{formatDate(detailTarget.updatedAt)}</dd></div>
                      </dl>
                    </section>

                    {detailTarget.note && (
                      <section aria-labelledby="order-note-title" className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                        <h3 id="order-note-title" className="text-sm font-bold text-slate-900">Ghi chú đơn hàng</h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{detailTarget.note}</p>
                      </section>
                    )}
                    {detailTarget.cancelReason && (
                      <section aria-labelledby="order-cancel-reason-title" className="rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5">
                        <h3 id="order-cancel-reason-title" className="text-sm font-bold text-red-800">Lý do hủy</h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-red-700">{detailTarget.cancelReason}</p>
                      </section>
                    )}
                  </aside>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {paymentLogTarget && <OrderPaymentLogDialog paymentLogTarget={paymentLogTarget}
        paymentLogError={paymentLogError} isLoadingPaymentLog={isLoadingPaymentLog} closePaymentLog={closePaymentLog} />}

      {cancelTarget && <OrderCancelDialog
        cancelTarget={cancelTarget}
        isCancelling={isCancelling}
        cancelReason={cancelReason}
        cancelError={cancelError}
        setCancelTarget={setCancelTarget}
        setCancelReason={setCancelReason}
        cancelOrder={cancelOrder} />}

      {statusTarget && <OrderStatusDialog
        statusTarget={statusTarget}
        isUpdating={isUpdating}
        nextStatus={nextStatus}
        statusNote={statusNote}
        statusError={statusError}
        setStatusTarget={setStatusTarget}
        setNextStatus={setNextStatus}
        setStatusNote={setStatusNote}
        getAllowedTransitions={getAllowedTransitions}
        updateStatus={updateStatus} />}
    </main>
  );
}
