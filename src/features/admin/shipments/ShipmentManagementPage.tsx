import {
  type EditableShipmentStatus,
  type ShipmentRow,
  getError,
  formatDate,
  formatMoney,
  parseDimension,
} from './shipmentHelpers';
import { ShipmentCreateDialog } from './components/ShipmentCreateDialog';
import { ShipmentDetailsDialog } from './components/ShipmentDetailsDialog';
import { ShipmentStatusDialog } from './components/ShipmentStatusDialog';
import { getCurrentAccessToken } from '../../../shared/auth/authSession';
import { useStaffAccess } from '../../../shared/auth/useStaffAccess';
import { useEffect, useState, type FormEvent } from 'react';

import { AlertCircle, Eye, Plus, RefreshCw, Search, Truck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  checkoutService,
  type CreateShipmentRequest,
  type OrderDetailsResponse,
  type ShipmentDetailsResponse,
  type ShipmentProvider,
  type ShipmentRequiredNote,
  type UpdateShipmentStatusRequest,
} from '../../../shared/api/endpoints/checkoutApi';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import {
  getShipmentStatusLabel,
  getShipmentStatusStyle,
  getShipmentStatusTransitions,
  normalizeStatusKey,
  shipmentStatusOptions,
} from '../../../shared/utils/statusMapper';

export function ShipmentManagementPage() {
  const { canManage, canUpdateShipment } = useStaffAccess();
  const token = getCurrentAccessToken() || '';
  const [searchParams, setSearchParams] = useSearchParams();
  const preselectedOrderId = searchParams.get('orderId');
  const [orders, setOrders] = useState<OrderDetailsResponse[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [shipments, setShipments] = useState<ShipmentRow[]>([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasPreviousPage, setHasPreviousPage] = useState(false);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [reload, setReload] = useState(0);
  const [ordersReload, setOrdersReload] = useState(0);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [provider, setProvider] = useState<ShipmentProvider>('GHN');
  const [serviceCode, setServiceCode] = useState('');
  const [requiredNote, setRequiredNote] = useState<ShipmentRequiredNote>('CHOXEMHANGKHONGTHU');
  const [parcelLengthCm, setParcelLengthCm] = useState('');
  const [parcelWidthCm, setParcelWidthCm] = useState('');
  const [parcelHeightCm, setParcelHeightCm] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<ShipmentDetailsResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [editingShipment, setEditingShipment] = useState<ShipmentRow | null>(null);
  const [nextStatus, setNextStatus] = useState<EditableShipmentStatus>('Created');
  const [providerStatus, setProviderStatus] = useState('');
  const [description, setDescription] = useState('');
  const [occurredAt, setOccurredAt] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [pendingCancelId, setPendingCancelId] = useState<string | null>(null);

  const requestKey = `${pageNumber}:${searchTerm}:${statusFilter}:${reload}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setPageNumber(1);
      setSearchTerm(search.trim());
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    let active = true;
    retryWithRefreshedSession(token, (validToken) => checkoutService.getAdminShipments(validToken, {
      pageNumber,
      pageSize: 20,
      searchTerm: searchTerm || undefined,
      status: statusFilter || undefined,
      isDescending: false,
    }))
      .then((shipmentPage) => {
        if (!active) return;
        const shipmentRows = shipmentPage.items.map((shipment): ShipmentRow => {
          if (!shipment.id || !shipment.orderId) {
            throw new Error('Dữ liệu vận đơn từ API thiếu mã vận đơn hoặc mã đơn hàng.');
          }
          return { ...shipment, id: shipment.id, orderId: shipment.orderId };
        });
        setShipments(shipmentRows);
        setTotalCount(shipmentPage.totalCount);
        setTotalPages(Math.max(shipmentPage.totalPages, 1));
        setHasPreviousPage(Boolean(shipmentPage.hasPreviousPage));
        setHasNextPage(Boolean(shipmentPage.hasNextPage));
        setError(null);
      })
      .catch((reason) => {
        if (!active) return;
        setShipments([]);
        setTotalCount(0);
        setError(getError(reason));
      })
      .finally(() => active && setLoadedKey(requestKey));
    return () => { active = false; };
  }, [token, pageNumber, searchTerm, statusFilter, reload, requestKey]);

  useEffect(() => {
    let active = true;
    retryWithRefreshedSession(token, (validToken) => checkoutService.getAllOrders(validToken))
      .then((orderData) => {
        if (active) {
          setOrders(orderData);
          setOrdersError(null);
        }
      })
      .catch((reason) => {
        if (active) {
          setOrders([]);
          setOrdersError(getError(reason));
        }
      })
      .finally(() => active && setOrdersLoading(false));
    return () => { active = false; };
  }, [token, ordersReload]);

  useEffect(() => {
    if (!preselectedOrderId || ordersLoading) return;
    setSelectedOrderId(preselectedOrderId);
    setFormError(null);
    setIsCreateOpen(true);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('orderId');
    setSearchParams(nextParams, { replace: true });
  }, [ordersLoading, preselectedOrderId, searchParams, setSearchParams]);

  const resetCreateForm = () => {
    setSelectedOrderId('');
    setProvider('GHN');
    setServiceCode('');
    setRequiredNote('CHOXEMHANGKHONGTHU');
    setParcelLengthCm('');
    setParcelWidthCm('');
    setParcelHeightCm('');
    setFormError(null);
  };

  const submitCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const order = orders.find((item) => item.id === selectedOrderId);
    if (!order) {
      setFormError('Vui lòng chọn đơn hàng.');
      return;
    }

    let payload: CreateShipmentRequest;
    try {
      payload = {
        orderId: selectedOrderId,
        provider,
        serviceCode: serviceCode.trim() || null,
        parcelLengthCm: parseDimension(parcelLengthCm, 'Chiều dài'),
        parcelWidthCm: parseDimension(parcelWidthCm, 'Chiều rộng'),
        parcelHeightCm: parseDimension(parcelHeightCm, 'Chiều cao'),
        requiredNote,
      };
    } catch (reason) {
      setFormError(getError(reason));
      return;
    }

    setFormError(null);
    setError(null);
    setNotice(null);
    setIsCreating(true);
    try {
      await retryWithRefreshedSession(token, (validToken) => checkoutService.createShipment(validToken, payload));
      setIsCreateOpen(false);
      resetCreateForm();
      setPageNumber(1);
      setReload((value) => value + 1);
      setOrdersLoading(true);
      setOrdersReload((value) => value + 1);
      setNotice(`Đã tạo vận đơn cho đơn ${order.orderCode ?? order.id}.`);
    } catch (reason) {
      setFormError(getError(reason));
    } finally {
      setIsCreating(false);
    }
  };

  const openDetails = async (shipment: ShipmentRow) => {
    setSelectedShipment(shipment);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const details = await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.getShipmentById(validToken, shipment.id),
      );
      setSelectedShipment(details);
    } catch (reason) {
      setDetailError(getError(reason));
    } finally {
      setDetailLoading(false);
    }
  };

  const openStatusEditor = (shipment: ShipmentRow) => {
    const transitions = getShipmentStatusTransitions(shipment.status);
    if (!transitions.length) return;
    setEditingShipment(shipment);
    setNextStatus(transitions[0].value);
    setProviderStatus('');
    setDescription('');
    setOccurredAt('');
  };

  const updateStatus = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingShipment) return;
    if (!getShipmentStatusTransitions(editingShipment.status).some((status) => status.value === nextStatus)) {
      setError('Trạng thái vận đơn được chọn không hợp lệ với trạng thái hiện tại.');
      return;
    }

    const payload: UpdateShipmentStatusRequest = {
      status: nextStatus,
      ...(providerStatus.trim() ? { providerStatus: providerStatus.trim() } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(occurredAt ? { occurredAt: new Date(occurredAt).toISOString() } : {}),
    };

    setError(null);
    setNotice(null);
    setIsUpdating(true);
    try {
      const updatedShipment = await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.updateShipmentStatus(validToken, editingShipment.id, payload),
      );
      setShipments((current) => current.map((item) =>
        item.id === editingShipment.id ? { ...item, ...updatedShipment } : item,
      ));
      setEditingShipment(null);
      setNotice('Cập nhật vận đơn thành công — Trạng thái đơn hàng đã được đồng bộ.');
    } catch (reason) {
      setError(getError(reason));
    } finally {
      setIsUpdating(false);
    }
  };

  const cancelShipment = async (shipment: ShipmentRow) => {
    if (!canManage || !window.confirm(`Hủy vận đơn ${shipment.trackingCode ?? shipment.id}?`)) return;
    setError(null);
    setNotice(null);
    setPendingCancelId(shipment.id);
    try {
      await retryWithRefreshedSession(token, (validToken) => checkoutService.cancelShipment(validToken, shipment.id));
      setShipments((current) => current.map((item) =>
        item.id === shipment.id ? { ...item, status: 'Cancelled' } : item,
      ));
      setNotice(`Đã hủy vận đơn ${shipment.trackingCode ?? shipment.id}.`);
    } catch (reason) {
      setError(getError(reason));
    } finally {
      setPendingCancelId(null);
    }
  };

  const openCreateDialog = () => {
    resetCreateForm();
    setIsCreateOpen(true);
  };

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-4 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Quản trị hệ thống</p>
            <h1 className="mt-1 text-2xl font-extrabold">Quản lý vận đơn</h1>
            <p className="mt-1 text-sm text-slate-500">Theo dõi hành trình, cập nhật trạng thái và tạo vận đơn.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setReload((value) => value + 1)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Tải lại
            </button>
            <button
              type="button"
              onClick={openCreateDialog}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tạo vận đơn
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {notice && <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Truck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-bold">Danh sách vận đơn</h2>
                <p className="text-xs text-slate-500">{totalCount} vận đơn</p>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-[minmax(230px,1fr)_220px]">
              <label className="relative block">
                <span className="sr-only">Tìm theo mã vận đơn hoặc mã đơn hàng</span>
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Mã vận đơn hoặc mã đơn hàng"
                  className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <label>
                <span className="sr-only">Lọc theo trạng thái vận đơn</span>
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setPageNumber(1);
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Tất cả trạng thái</option>
                  {shipmentStatusOptions.map((status) => (
                    <option key={status.value} value={status.value}>{status.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5" aria-label="Đang tải vận đơn">
              {[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
            </div>
          ) : shipments.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <Truck className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
              <h3 className="mt-3 font-semibold">{error ? 'Không tải được danh sách vận đơn' : 'Chưa có vận đơn phù hợp'}</h3>
              <p className="mt-1 text-sm text-slate-500">{error ? 'Kiểm tra quyền truy cập hoặc thử tải lại.' : 'Thử đổi bộ lọc hoặc tạo vận đơn mới.'}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Mã vận đơn</th>
                    <th className="px-5 py-3">Mã đơn hàng</th>
                    <th className="px-5 py-3">Đối tác</th>
                    <th className="px-5 py-3">Phí vận chuyển</th>
                    <th className="px-5 py-3">Trạng thái</th>
                    <th className="px-5 py-3">Dự kiến giao</th>
                    <th className="px-5 py-3">Ngày tạo</th>
                    <th className="px-5 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shipments.map((shipment) => {
                    const terminal = ['DELIVERED', 'RETURNED', 'CANCELLED'].includes(normalizeStatusKey(shipment.status));
                    const hasStatusTransitions = getShipmentStatusTransitions(shipment.status).length > 0;
                    const trackingCode = shipment.trackingCode ?? shipment.providerOrderCode ?? shipment.id;
                    return (
                      <tr key={shipment.id} className="hover:bg-blue-50/40">
                        <td className="px-5 py-4 text-sm font-bold text-blue-700">#{trackingCode}</td>
                        <td className="px-5 py-4 text-sm font-semibold">
                          <Link
                            to={`/admin/orders/${encodeURIComponent(shipment.orderId)}`}
                            aria-label={`Mở quản lý đơn hàng ${shipment.orderCode ?? shipment.orderId}`}
                            className="text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-blue-700"
                          >
                            #{shipment.orderCode ?? shipment.orderId}
                          </Link>
                        </td>
                        <td className="px-5 py-4 text-sm">{shipment.provider ?? '—'}</td>
                        <td className="px-5 py-4 text-sm">{formatMoney(shipment.shippingFee)}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getShipmentStatusStyle(shipment.status)}`}>
                            {getShipmentStatusLabel(shipment.status)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs">{formatDate(shipment.estimatedDeliveryAt ?? shipment.expectedDeliveryAt ?? shipment.estimatedDeliveryDate ?? shipment.expectedDeliveryDate)}</td>
                        <td className="px-5 py-4 text-xs">{formatDate(shipment.createdAt)}</td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => void openDetails(shipment)}
                              aria-label={`Xem hành trình vận đơn ${trackingCode}`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Chi tiết
                            </button>
                            {canUpdateShipment && hasStatusTransitions && (
                              <button
                                type="button"
                                onClick={() => openStatusEditor(shipment)}
                                disabled={pendingCancelId === shipment.id}
                                className="h-9 rounded-lg border border-blue-200 px-2.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50 disabled:opacity-50"
                              >
                                Cập nhật
                              </button>
                            )}
                            {canManage && !terminal && (
                              <button
                                type="button"
                                disabled={pendingCancelId === shipment.id}
                                onClick={() => void cancelShipment(shipment)}
                                className="h-9 rounded-lg border border-red-200 px-2.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                              >
                                {pendingCancelId === shipment.id ? 'Đang hủy…' : 'Hủy'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!isLoading && totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-500">Trang {pageNumber} / {totalPages}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!hasPreviousPage}
                  onClick={() => setPageNumber((page) => page - 1)}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={!hasNextPage}
                  onClick={() => setPageNumber((page) => page + 1)}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  Tiếp
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {isCreateOpen && (
        <ShipmentCreateDialog
          orders={orders}
          ordersLoading={ordersLoading}
          setOrdersLoading={setOrdersLoading}
          ordersError={ordersError}
          setOrdersError={setOrdersError}
          setOrdersReload={setOrdersReload}
          setIsCreateOpen={setIsCreateOpen}
          isCreating={isCreating}
          selectedOrderId={selectedOrderId}
          setSelectedOrderId={setSelectedOrderId}
          provider={provider}
          setProvider={setProvider}
          serviceCode={serviceCode}
          setServiceCode={setServiceCode}
          requiredNote={requiredNote}
          setRequiredNote={setRequiredNote}
          parcelLengthCm={parcelLengthCm}
          setParcelLengthCm={setParcelLengthCm}
          parcelWidthCm={parcelWidthCm}
          setParcelWidthCm={setParcelWidthCm}
          parcelHeightCm={parcelHeightCm}
          setParcelHeightCm={setParcelHeightCm}
          formError={formError}
          submitCreate={submitCreate} />
      )}

      {selectedShipment && (
        <ShipmentDetailsDialog
          selectedShipment={selectedShipment}
          setSelectedShipment={setSelectedShipment}
          detailLoading={detailLoading}
          detailError={detailError} />
      )}

      {canUpdateShipment && editingShipment && (
        <ShipmentStatusDialog
          editingShipment={editingShipment}
          setEditingShipment={setEditingShipment}
          nextStatus={nextStatus}
          setNextStatus={setNextStatus}
          providerStatus={providerStatus}
          setProviderStatus={setProviderStatus}
          description={description}
          setDescription={setDescription}
          occurredAt={occurredAt}
          setOccurredAt={setOccurredAt}
          isUpdating={isUpdating}
          updateStatus={updateStatus} />
      )}
    </main>
  );
}
