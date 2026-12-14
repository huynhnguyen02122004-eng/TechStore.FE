import { NotificationListItem } from './components/NotificationListItem';
import { NotificationIcon } from './components/NotificationIcon';
import { isNotificationItem, isNotificationsChanged, mergeRealtimeNotification } from './notificationUtils';
import { Bell, CheckCheck, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';
import type { NotificationItem, NotificationsChanged } from '../../../shared/api/dto/notifications.dto';
import { authSessionUpdatedEvent, getCurrentAccessToken } from '../../../shared/auth/authSession';
import { getNotificationError, notificationsApi } from '../../../shared/api/endpoints/notificationsApi';

const pageSize = 20;

type NotificationFilter = 'all' | 'unread';

type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export function NotificationCenter({ accountId }: { accountId: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { request, enabled } = useAuthenticatedRequest();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [countError, setCountError] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [markingIds, setMarkingIds] = useState<Set<string>>(() => new Set());
  const [markingAll, setMarkingAll] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [toast, setToast] = useState<NotificationItem | null>(null);
  const [authRevision, setAuthRevision] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const itemsRef = useRef(items);
  const accountIdRef = useRef(accountId);
  const toastedIdsRef = useRef(new Set<string>());
  const controllersRef = useRef(new Set<AbortController>());
  const requestVersionRef = useRef(0);
  const refreshRunningRef = useRef(false);
  const refreshPendingRef = useRef(false);
  const refreshTimerRef = useRef<{ id: number | null }>({ id: null });
  const syncRef = useRef<() => void>(() => undefined);
  const scheduleRefreshRef = useRef<(delay?: number) => void>(() => undefined);
  const restartConnectionRef = useRef<() => void>(() => undefined);
  const filterRef = useRef(filter);
  const previousLocationRef = useRef(location.key);
  const requestRef = useRef(request);

  useEffect(() => {
    requestRef.current = request;
  }, [request]);

  const scopedRequest = useCallback(async <T,>(
    operation: (token: string, signal: AbortSignal) => Promise<T>,
  ): Promise<T> => {
    const controller = new AbortController();
    controllersRef.current.add(controller);
    try {
      return await requestRef.current((token) => operation(token, controller.signal));
    } finally {
      controllersRef.current.delete(controller);
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (!enabled || !accountId) return;
    if (refreshRunningRef.current) {
      refreshPendingRef.current = true;
      return;
    }

    refreshRunningRef.current = true;
    refreshPendingRef.current = false;
    const currentAccount = accountId;
    const requestVersion = ++requestVersionRef.current;
    if (itemsRef.current.length === 0) setIsLoadingList(true);
    setListError(null);
    const unreadOnly = filter === 'unread';
    const [listResult, countResult] = await Promise.allSettled([
      scopedRequest((token, signal) => notificationsApi.list(token, 1, pageSize, unreadOnly, signal)),
      scopedRequest((token, signal) => notificationsApi.unreadCount(token, signal)),
    ]);

    if (accountIdRef.current === currentAccount && requestVersionRef.current === requestVersion) {
      if (listResult.status === 'fulfilled') {
        itemsRef.current = listResult.value.items;
        setItems(listResult.value.items);
        setHasNextPage(listResult.value.hasNextPage);
        setPageNumber(1);
        setListError(null);
      } else {
        setListError(getNotificationError(listResult.reason, 'Không thể tải thông báo.'));
      }

      if (countResult.status === 'fulfilled') {
        setUnreadCount(countResult.value.unreadCount);
        setCountError(null);
      } else {
        setCountError(getNotificationError(countResult.reason, 'Không thể tải số thông báo chưa đọc.'));
      }
    }

    if (accountIdRef.current === currentAccount && requestVersionRef.current === requestVersion) {
      setIsLoadingList(false);
    }
    refreshRunningRef.current = false;
    if (refreshPendingRef.current) scheduleRefreshRef.current(0);
  }, [accountId, enabled, filter, scopedRequest]);

  const cancelScheduledRefresh = useCallback(() => {
    if (refreshTimerRef.current.id !== null) window.clearTimeout(refreshTimerRef.current.id);
    refreshTimerRef.current.id = null;
  }, []);

  const scheduleRefresh = useCallback((delay = 180) => {
    requestVersionRef.current += 1;
    cancelScheduledRefresh();
    refreshTimerRef.current.id = window.setTimeout(() => {
      refreshTimerRef.current.id = null;
      syncRef.current();
    }, delay);
  }, [cancelScheduledRefresh]);
  useEffect(() => {
    syncRef.current = refreshData;
    scheduleRefreshRef.current = scheduleRefresh;
  }, [refreshData, scheduleRefresh]);

  useEffect(() => {
    const updateAuth = () => {
      setAuthRevision((revision) => revision + 1);
      restartConnectionRef.current();
    };
    const updateAuthFromStorage = (event: StorageEvent) => {
      if (event.key === null || ['accessToken', 'user', 'tokenType', 'accessTokenExpiresAtUtc'].includes(event.key)) {
        updateAuth();
      }
    };
    window.addEventListener(authSessionUpdatedEvent, updateAuth);
    window.addEventListener('storage', updateAuthFromStorage);
    return () => {
      window.removeEventListener(authSessionUpdatedEvent, updateAuth);
      window.removeEventListener('storage', updateAuthFromStorage);
    };
  }, []);

  useEffect(() => {
    const controllers = controllersRef.current;
    const refreshTimer = refreshTimerRef.current;
    return () => {
      for (const controller of controllers) controller.abort();
      controllers.clear();
      if (refreshTimer.id !== null) window.clearTimeout(refreshTimer.id);
      refreshTimer.id = null;
    };
  }, []);

  useEffect(() => {
    if (enabled) scheduleRefresh(0);
  }, [accountId, authRevision, enabled, scheduleRefresh]);

  useEffect(() => {
    const syncWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        setHasNextPage(false);
        scheduleRefresh(0);
      }
    };
    document.addEventListener('visibilitychange', syncWhenVisible);
    return () => document.removeEventListener('visibilitychange', syncWhenVisible);
  }, [scheduleRefresh]);

  useEffect(() => {
    if (previousLocationRef.current !== location.key) {
      previousLocationRef.current = location.key;
      setIsOpen(false);
    }
  }, [location.key]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!enabled || !accountId) {
      return;
    }

    let disposed = false;
    let forbidden = false;
    let retryTimer: number | null = null;
    let retryAttempt = 0;
    let connection: HubConnection | null = null;

    const scheduleStart = () => {
      if (disposed || forbidden || retryTimer !== null) return;
      const delay = Math.min(1000 * (2 ** retryAttempt), 30_000);
      retryAttempt += 1;
      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        void startConnection();
      }, delay);
    };

    const onNotificationCreated = (item: NotificationItem) => {
      if (disposed || !isNotificationItem(item) || accountIdRef.current !== accountId) return;
      const existing = itemsRef.current.find((current) => current.id === item.id);
      const merged = mergeRealtimeNotification(existing, item);
      const nextItems = filterRef.current === 'unread' && merged.readAt !== null
        ? itemsRef.current.filter((current) => current.id !== item.id)
        : [merged, ...itemsRef.current.filter((current) => current.id !== item.id)];
      itemsRef.current = nextItems;
      setItems(nextItems);
      if (!existing && item.readAt === null && !toastedIdsRef.current.has(item.id)) {
        toastedIdsRef.current.add(item.id);
        setToast(item);
      }
      setHasNextPage(false);
      scheduleRefreshRef.current();
    };

    const onNotificationsChanged = (payload: NotificationsChanged) => {
      if (disposed || !isNotificationsChanged(payload)) return;
      setHasNextPage(false);
      scheduleRefreshRef.current();
    };

    const startConnection = async () => {
      if (disposed) return;
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
        retryTimer = null;
      }
      setConnectionStatus('connecting');
      setConnectionError(null);
      try {
        if (!connection) {
          const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || '/api/v1';
          const hubUrl = new URL('/hubs/notifications', new URL(apiBaseUrl, window.location.origin)).toString();
          connection = new HubConnectionBuilder()
            .withUrl(hubUrl, { accessTokenFactory: () => getCurrentAccessToken() ?? '' })
            .withAutomaticReconnect()
            .build();
          connection.on('NotificationCreated', onNotificationCreated);
          connection.on('NotificationsChanged', onNotificationsChanged);
          connection.onreconnecting(() => {
            if (!disposed) setConnectionStatus('reconnecting');
          });
          connection.onreconnected(() => {
            if (disposed) return;
            retryAttempt = 0;
            setConnectionStatus('connected');
            setConnectionError(null);
            setHasNextPage(false);
            scheduleRefreshRef.current();
          });
          connection.onclose((error) => {
            if (disposed) return;
            setConnectionStatus('disconnected');
            if (error) setConnectionError('Kết nối thông báo đã ngắt. Đang thử kết nối lại.');
            scheduleStart();
          });
        }

        if (connection.state === HubConnectionState.Disconnected) await connection.start();
        if (disposed) {
          await connection.stop();
          return;
        }
        retryAttempt = 0;
        setConnectionStatus('connected');
        setConnectionError(null);
        scheduleRefreshRef.current();
      } catch (error) {
        if (disposed) return;
        setConnectionStatus('disconnected');
        setConnectionError(getNotificationError(error, 'Không thể kết nối thông báo thời gian thực.'));
        if (typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 403) {
          forbidden = true;
          if (connection && connection.state !== HubConnectionState.Disconnected) void connection.stop();
          return;
        }
        if (typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 401) {
          try {
            await scopedRequest((token, signal) => notificationsApi.unreadCount(token, signal));
          } catch (refreshError) {
            if (!disposed) setConnectionError(getNotificationError(refreshError, 'Không thể làm mới phiên đăng nhập cho Notifications.'));
          }
        }
        scheduleStart();
      }
    };

    restartConnectionRef.current = () => {
      if (disposed || forbidden || !connection) return;
      const activeConnection = connection;
      const restart = async () => {
        if (activeConnection.state !== HubConnectionState.Disconnected) await activeConnection.stop();
        if (retryTimer !== null) {
          window.clearTimeout(retryTimer);
          retryTimer = null;
        }
        if (disposed) return;
        retryAttempt = 0;
        void startConnection();
      };
      void restart();
    };

    void startConnection();
    return () => {
      disposed = true;
      restartConnectionRef.current = () => undefined;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      if (connection) {
        connection.off('NotificationCreated', onNotificationCreated);
        connection.off('NotificationsChanged', onNotificationsChanged);
        if (connection.state !== HubConnectionState.Disconnected) void connection.stop();
      }
    };
  }, [accountId, enabled, scopedRequest]);

  const loadMore = async () => {
    if (!enabled || !hasNextPage || isLoadingMore) return;
    setIsLoadingMore(true);
    const currentAccount = accountId;
    const requestVersion = ++requestVersionRef.current;
    const nextPage = pageNumber + 1;
    try {
      const result = await scopedRequest((token, signal) =>
        notificationsApi.list(token, nextPage, pageSize, filter === 'unread', signal));
      if (accountIdRef.current !== currentAccount || requestVersionRef.current !== requestVersion) return;
      const mergedItems = new Map(itemsRef.current.map((item) => [item.id, item]));
      for (const item of result.items) {
        const existing = mergedItems.get(item.id);
        mergedItems.set(item.id, existing ? { ...item, readAt: item.readAt ?? existing.readAt } : item);
      }
      const nextItems = [...mergedItems.values()];
      itemsRef.current = nextItems;
      setItems(nextItems);
      setPageNumber(nextPage);
      setHasNextPage(result.hasNextPage);
      setListError(null);
    } catch (error) {
      if (accountIdRef.current === currentAccount && requestVersionRef.current === requestVersion) {
        setListError(getNotificationError(error, 'Không thể tải thêm thông báo.'));
      }
    } finally {
      if (accountIdRef.current === currentAccount) setIsLoadingMore(false);
    }
  };

  const markRead = async (item: NotificationItem) => {
    if (item.readAt || markingIds.has(item.id)) return;
    setMarkingIds((current) => new Set(current).add(item.id));
    setOperationError(null);
    try {
      await scopedRequest((token, signal) => notificationsApi.markRead(token, item.id, signal));
      setHasNextPage(false);
      scheduleRefresh(0);
    } catch (error) {
      setOperationError(getNotificationError(error, 'Không thể đánh dấu thông báo đã đọc.'));
      if (typeof error === 'object' && error !== null && 'response' in error) {
        const status = (error as { response?: { status?: number } }).response?.status;
        if (status === 404) {
          setHasNextPage(false);
          scheduleRefresh(0);
        }
      }
    } finally {
      setMarkingIds((current) => {
        const next = new Set(current);
        next.delete(item.id);
        return next;
      });
    }
  };

  const markAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    setOperationError(null);
    try {
      await scopedRequest((token, signal) => notificationsApi.markAllRead(token, signal));
      setHasNextPage(false);
      scheduleRefresh(0);
    } catch (error) {
      setOperationError(getNotificationError(error, 'Không thể đánh dấu tất cả thông báo đã đọc.'));
    } finally {
      setMarkingAll(false);
    }
  };

  const openNotification = async (item: NotificationItem) => {
    let destination: string | null = null;
    if (item.entityId && item.entityType.toLowerCase() === 'order') {
      destination = `/admin/orders/${encodeURIComponent(item.entityId)}`;
    } else if (item.entityId && item.entityType.toLowerCase() === 'conversation') {
      destination = `/admin/chat?conversationId=${encodeURIComponent(item.entityId)}`;
    } else if (item.entityId && item.entityType.toLowerCase() === 'goodsreceipt') {
      destination = `/admin/goods-receipts/${encodeURIComponent(item.entityId)}`;
    }

    if (!item.readAt) {
      try {
        await scopedRequest((token, signal) => notificationsApi.markRead(token, item.id, signal));
        scheduleRefresh(0);
      } catch (error) {
        setOperationError(getNotificationError(error, 'Không thể xác nhận trạng thái đã đọc. Vẫn đang mở nội dung.'));
        if (typeof error === 'object' && error !== null && 'response' in error) {
          const status = (error as { response?: { status?: number } }).response?.status;
          if (status === 404) {
            setHasNextPage(false);
            scheduleRefresh(0);
          }
        }
      }
    }

    setToast(null);
    setIsOpen(false);
    if (destination) {
      navigate(destination);
    } else {
      setOperationError('Chưa thể mở nội dung của loại thông báo này.');
    }
  };

  const unreadLabel = unreadCount === null
    ? 'Chưa tải được số thông báo chưa đọc'
    : `${unreadCount.toLocaleString('vi-VN')} thông báo chưa đọc`;
  const badgeLabel = unreadCount !== null && unreadCount > 99 ? '99+' : unreadCount;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Thông báo"
        aria-expanded={isOpen}
        aria-controls="admin-notifications-panel"
        onClick={() => setIsOpen((open) => {
          if (!open) {
            setHasNextPage(false);
            scheduleRefresh(0);
          }
          return !open;
        })}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        {unreadCount !== null && unreadCount > 0 && (
          <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-red-600 px-1 py-0.5 text-center text-[10px] font-bold leading-4 text-white ring-2 ring-white" aria-hidden="true">
            {badgeLabel}
          </span>
        )}
      </button>
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">{unreadCount === null ? '' : unreadLabel}</span>

      {isOpen && (
        <section
          id="admin-notifications-panel"
          aria-label="Thông báo"
          className="absolute right-0 top-full z-[70] mt-2 flex max-h-[min(34rem,calc(100dvh-6rem))] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <header className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">Thông báo</h2>
              <button
                type="button"
                onClick={() => void markAllRead()}
                disabled={markingAll || unreadCount === 0}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {markingAll
                  ? <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  : <CheckCheck className="h-4 w-4" aria-hidden="true" />}
                Đánh dấu tất cả đã đọc
              </button>
            </div>
            <div className="mt-3 flex gap-2" role="group" aria-label="Lọc thông báo">
              {([{ value: 'all', label: 'Tất cả' }, { value: 'unread', label: 'Chưa đọc' }] as const).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={filter === option.value}
                  onClick={() => {
                    if (filter === option.value) return;
                    filterRef.current = option.value;
                    setFilter(option.value);
                    setItems([]);
                    itemsRef.current = [];
                    setPageNumber(1);
                    setHasNextPage(false);
                    setIsLoadingList(true);
                    scheduleRefresh(0);
                  }}
                  className={`min-h-9 rounded-full px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${filter === option.value ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {option.label}
                </button>
              ))}
              <button
                type="button"
                aria-label="Tải lại thông báo"
                onClick={() => {
                  setHasNextPage(false);
                  scheduleRefresh(0);
                }}
                className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {countError && <p role="alert" className="mt-2 text-xs text-red-700">{countError}</p>}
            {connectionError && <p className="mt-2 text-xs text-amber-800">{connectionError}</p>}
            {connectionStatus !== 'connected' && (
              <p className="mt-1 text-[11px] text-slate-500">
                {connectionStatus === 'reconnecting' || connectionStatus === 'connecting' ? 'Đang kết nối thông báo…' : 'Realtime đang mất kết nối; có thể tải lại qua API.'}
              </p>
            )}
          </header>

          {operationError && (
            <div role="alert" className="border-b border-red-100 bg-red-50 px-4 py-2 text-xs text-red-800">
              <span>{operationError}</span>
              <button type="button" onClick={() => setOperationError(null)} aria-label="Đóng lỗi" className="ml-2 inline-flex h-6 w-6 items-center justify-center rounded hover:bg-red-100">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {isLoadingList && items.length === 0 ? (
              <div role="status" className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500">
                <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Đang tải thông báo…
              </div>
            ) : listError && items.length === 0 ? (
              <div className="p-4 text-center">
                <p role="alert" className="text-sm text-red-700">{listError}</p>
                <button type="button" onClick={() => scheduleRefresh(0)} className="mt-3 min-h-9 rounded-lg px-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">Thử lại</button>
              </div>
            ) : items.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-slate-500">
                {filter === 'unread' ? 'Bạn không có thông báo chưa đọc.' : 'Chưa có thông báo nào.'}
              </p>
            ) : (
              <ul>
                {items.map((item) => (
                  <NotificationListItem
                    key={item.id}
                    item={item}
                    markingIds={markingIds}
                    openNotification={openNotification}
                    markRead={markRead}
                  />
                ))}
              </ul>
            )}
            {listError && items.length > 0 && (
              <div role="alert" className="px-4 py-3 text-xs text-red-700">
                {listError}
                <button type="button" onClick={() => scheduleRefresh(0)} className="ml-2 font-semibold underline underline-offset-2">Thử lại</button>
              </div>
            )}
            {hasNextPage && (
              <button
                type="button"
                disabled={isLoadingMore}
                onClick={() => void loadMore()}
                className="flex min-h-11 w-full items-center justify-center gap-2 px-4 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 disabled:opacity-50"
              >
                {isLoadingMore && <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                {isLoadingMore ? 'Đang tải…' : 'Tải thêm'}
              </button>
            )}
          </div>
        </section>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[90] flex w-[min(24rem,calc(100vw-2rem))] items-start gap-3 rounded-2xl border border-blue-200 bg-white p-4 shadow-xl">
          <span className="mt-0.5 text-blue-600"><NotificationIcon item={toast} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900">{toast.title}</p>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">{toast.body}</p>
            <button type="button" onClick={() => void openNotification(toast)} className="mt-2 min-h-8 rounded px-1 text-xs font-bold text-blue-700 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              Mở thông báo
            </button>
          </div>
          <button type="button" onClick={() => setToast(null)} aria-label="Đóng thông báo mới" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {!isOpen && operationError && (
        <div role="alert" className="fixed bottom-5 right-5 z-[100] flex w-[min(24rem,calc(100vw-2rem))] items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 shadow-lg">
          <span>{operationError}</span>
          <button type="button" onClick={() => setOperationError(null)} aria-label="Đóng lỗi thao tác thông báo" className="flex h-7 w-7 shrink-0 items-center justify-center rounded hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
