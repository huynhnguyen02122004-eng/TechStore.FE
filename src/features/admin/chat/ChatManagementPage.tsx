import { AdminConversationList } from './components/AdminConversationList';
import {
  type ConversationFilter,
  type ConnectionStatus,
  pageSize,
  modeLabels,
  modeStyles,
  isChatUpdate,
  upsertConversations,
  customerLabel,
  getChatError,
  connectionLabel,
} from './adminChatHelpers';
import { InlineChatError } from './components/InlineChatError';
import { AdminChatComposer } from './components/AdminChatComposer';
import { MessageBubble } from './components/AdminChatMessage';
import { mergeConversation, mergeMessages } from '../../../shared/chat/chatState';
import { useStaffAccess } from '../../../shared/auth/useStaffAccess';
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';
import axios from 'axios';
import {
  ArrowDown,
  ArrowLeft,
  Headset,
  LoaderCircle,
  MoreHorizontal,
  RefreshCw,
  UserRound,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  AdminModal,
  EmptyState,
  LoadingState,
  Notice,
  primaryClass,
  secondaryClass,
} from '../../../shared/components/AdminDataUI';
import { dateText } from '../../../shared/components/adminDataUtils';
import type { ChatMessageResponse, ChatUpdate, ConversationResponse } from '../../../shared/api/dto/chat.dto';
import { adminChatApi } from '../../../shared/api/endpoints/chatApi';
import { authSessionUpdatedEvent, getCurrentAccessToken, getSavedUserProfile } from '../../../shared/auth/authSession';
import { isUnauthorized } from '../../../shared/auth/authenticatedRequest';
import { usersService } from '../../../shared/api/endpoints/usersApi';
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';

function ChatManagementForAccount() {
  const { canManage } = useStaffAccess();
  const { request, accountId, enabled } = useAuthenticatedRequest();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const requestedConversationId = searchParams.get('conversationId');
  const [conversations, setConversations] = useState<ConversationResponse[]>([]);
  const conversationsRef = useRef(conversations);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);
  const [loadedPages, setLoadedPages] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const deferredSearch = useMemo(() => search.trim().toLocaleLowerCase('vi'), [search]);
  const [filter, setFilter] = useState<ConversationFilter>('ALL');
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeIdRef = useRef<string | null>(activeId);
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);
  const [activeConversation, setActiveConversation] = useState<ConversationResponse | null>(null);
  const [messageStore, setMessageStore] = useState<Record<string, ChatMessageResponse[]>>({});
  const messageStoreRef = useRef(messageStore);
  useEffect(() => {
    messageStoreRef.current = messageStore;
  }, [messageStore]);
  const [messagePages, setMessagePages] = useState<Record<string, number>>({});
  const [messageHasOlder, setMessageHasOlder] = useState<Record<string, boolean>>({});
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [isSending, setIsSending] = useState(false);
  const [sendingError, setSendingError] = useState<string | null>(null);
  const [uncertainSend, setUncertainSend] = useState(false);
  const [supportBusyId, setSupportBusyId] = useState<string | null>(null);
  const supportRequestsRef = useRef(new Map<string, Promise<ChatUpdate>>());
  const [isEndingSupport, setIsEndingSupport] = useState(false);
  const [showEndSupportModal, setShowEndSupportModal] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [connectionAttempt, setConnectionAttempt] = useState(0);
  const [notice, setNotice] = useState<{ message: string; error?: boolean } | null>(null);
  const [customerInfoOpen, setCustomerInfoOpen] = useState(false);
  const [newMessagesAvailable, setNewMessagesAvailable] = useState(false);
  const messageScrollerRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollRef = useRef(false);
  const preserveScrollHeightRef = useRef<number | null>(null);
  const nearBottomRef = useRef(true);
  const readInFlightRef = useRef(new Set<string>());
  const readDoneRef = useRef(new Set<string>());
  const requestedConversationRef = useRef<string | null>(null);
  const connectionRef = useRef<HubConnection | null>(null);
  const detailRequestRef = useRef(0);

  const applyConversation = useCallback((incoming: ConversationResponse) => {
    setConversations((current) => upsertConversations(current, [incoming]));
    setActiveConversation((current) => current?.id === incoming.id ? mergeConversation(current, incoming) : current);
  }, []);

  const applyChatUpdate = useCallback((update: ChatUpdate) => {
    if (!isChatUpdate(update)) return;
    applyConversation(update.conversation);
    const message = update.message;
    if (!message) return;
    const currentMessages = messageStoreRef.current[message.conversationId] ?? [];
    if (currentMessages.some((item) => item.id === message.id)) return;
    const nextMessages = mergeMessages(currentMessages, [message]);
    messageStoreRef.current = { ...messageStoreRef.current, [message.conversationId]: nextMessages };
    setMessageStore((current) => ({ ...current, [message.conversationId]: nextMessages }));
    if (activeIdRef.current === message.conversationId && !nearBottomRef.current) {
      setNewMessagesAvailable(true);
    } else if (activeIdRef.current === message.conversationId) {
      shouldScrollRef.current = true;
    }
  }, [applyConversation]);

  const applyChatUpdateRef = useRef(applyChatUpdate);
  useEffect(() => {
    applyChatUpdateRef.current = applyChatUpdate;
  }, [applyChatUpdate]);

  const applyFirstPage = useCallback((result: Awaited<ReturnType<typeof adminChatApi.listConversations>>, reset: boolean) => {
    setConversations((current) => reset
      ? upsertConversations([], result.items)
      : upsertConversations(current, result.items));
    setLoadedPages(1);
    setHasNextPage(result.hasNextPage);
    setListError(null);
  }, []);

  const refreshList = useCallback(async (reset = true) => {
    if (!enabled) return;
    if (reset) {
      setIsLoadingList(true);
      setListError(null);
    }
    try {
      const result = await request((token) => adminChatApi.listConversations(token, 1, pageSize));
      applyFirstPage(result, reset);
    } catch (error) {
      setListError(getChatError(error, 'Không thể tải danh sách hội thoại.'));
    } finally {
      setIsLoadingList(false);
    }
  }, [applyFirstPage, enabled, request]);

  const synchronizeActiveConversation = useCallback(async (conversationId: string) => {
    const [conversation, page] = await Promise.all([
      request((token) => adminChatApi.getConversation(token, conversationId)),
      request((token) => adminChatApi.getMessages(token, conversationId, 1, pageSize)),
    ]);
    applyConversation(conversation);
    const existing = messageStoreRef.current[conversationId] ?? [];
    const hasNewMessages = page.items.some((message) => !existing.some((item) => item.id === message.id));
    const merged = mergeMessages(existing, page.items);
    messageStoreRef.current = { ...messageStoreRef.current, [conversationId]: merged };
    setMessageStore((current) => ({ ...current, [conversationId]: merged }));
    if (activeIdRef.current === conversationId && hasNewMessages) {
      if (nearBottomRef.current) shouldScrollRef.current = true;
      else setNewMessagesAvailable(true);
    }
    setMessagePages((current) => ({ ...current, [conversationId]: 2 }));
    setMessageHasOlder((current) => ({ ...current, [conversationId]: page.hasNextPage }));
    return conversation;
  }, [applyConversation, request]);

  const handleReconnectSync = useCallback(async () => {
    await refreshList(true);
    const selectedId = activeIdRef.current;
    if (selectedId) await synchronizeActiveConversation(selectedId);
  }, [refreshList, synchronizeActiveConversation]);

  const handleReconnectSyncRef = useRef(handleReconnectSync);
  useEffect(() => {
    handleReconnectSyncRef.current = handleReconnectSync;
  }, [handleReconnectSync]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    request((token) => adminChatApi.listConversations(token, 1, pageSize))
      .then((result) => {
        if (active) applyFirstPage(result, true);
      })
      .catch((error: unknown) => {
        if (active) setListError(getChatError(error, 'Không thể tải danh sách hội thoại.'));
      })
      .finally(() => {
        if (active) setIsLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [applyFirstPage, enabled, request]);

  const openConversation = useCallback(async (conversation: ConversationResponse) => {
    const nextRequestId = detailRequestRef.current + 1;
    detailRequestRef.current = nextRequestId;
    activeIdRef.current = conversation.id;
    setActiveId(conversation.id);
    setActiveConversation(conversation);
    setHistoryError(null);
    setSendingError(null);
    setUncertainSend(false);
    setNewMessagesAvailable(false);
    shouldScrollRef.current = true;
    setIsLoadingHistory(true);
    try {
      const loaded = await synchronizeActiveConversation(conversation.id);
      if (detailRequestRef.current === nextRequestId) {
        setActiveConversation((current) => current?.id === loaded.id ? mergeConversation(current, loaded) : loaded);
      }
    } catch (error) {
      if (detailRequestRef.current === nextRequestId) {
        setHistoryError(getChatError(error, 'Không thể tải lịch sử hội thoại.'));
      }
    } finally {
      if (detailRequestRef.current === nextRequestId) setIsLoadingHistory(false);
    }
  }, [synchronizeActiveConversation]);

  useEffect(() => {
    if (!enabled || !requestedConversationId) return;
    const requestKey = `${accountId}:${location.key}:${requestedConversationId}`;
    if (requestedConversationRef.current === requestKey) return;
    requestedConversationRef.current = requestKey;
    let active = true;
    setFilter('ALL');
    setSearch('');
    request((token) => adminChatApi.getConversation(token, requestedConversationId))
      .then((conversation) => {
        if (active) void openConversation(conversation);
      })
      .catch((error: unknown) => {
        if (active) setHistoryError(getChatError(error, 'Không thể mở hội thoại từ thông báo.'));
      });
    return () => {
      active = false;
    };
  }, [accountId, enabled, location.key, openConversation, request, requestedConversationId]);

  const loadMoreConversations = useCallback(async () => {
    if (isLoadingMore || !hasNextPage) return;
    setIsLoadingMore(true);
    try {
      const nextPage = loadedPages + 1;
      const result = await request((token) => adminChatApi.listConversations(token, nextPage, pageSize));
      setConversations((current) => upsertConversations(current, result.items));
      setLoadedPages(nextPage);
      setHasNextPage(result.hasNextPage);
    } catch (error) {
      setListError(getChatError(error, 'Không thể tải thêm hội thoại.'));
    } finally {
      setIsLoadingMore(false);
    }
  }, [hasNextPage, isLoadingMore, loadedPages, request]);

  const loadOlderMessages = useCallback(async () => {
    if (!activeId || isLoadingOlder || !messageHasOlder[activeId]) return;
    const pageNumber = messagePages[activeId] ?? 2;
    const scroller = messageScrollerRef.current;
    preserveScrollHeightRef.current = scroller?.scrollHeight ?? null;
    setIsLoadingOlder(true);
    try {
      const result = await request((token) => adminChatApi.getMessages(token, activeId, pageNumber, pageSize));
      const existing = messageStoreRef.current[activeId] ?? [];
      const merged = mergeMessages(existing, result.items);
      messageStoreRef.current = { ...messageStoreRef.current, [activeId]: merged };
      setMessageStore((current) => ({ ...current, [activeId]: merged }));
      setMessagePages((current) => ({ ...current, [activeId]: pageNumber + 1 }));
      setMessageHasOlder((current) => ({ ...current, [activeId]: result.hasNextPage }));
      setHistoryError(null);
    } catch (error) {
      preserveScrollHeightRef.current = null;
      setHistoryError(getChatError(error, 'Không thể tải tin nhắn cũ hơn.'));
    } finally {
      setIsLoadingOlder(false);
    }
  }, [activeId, isLoadingOlder, messageHasOlder, messagePages, request]);

  useLayoutEffect(() => {
    const scroller = messageScrollerRef.current;
    if (!scroller) return;
    if (preserveScrollHeightRef.current !== null) {
      const oldHeight = preserveScrollHeightRef.current;
      scroller.scrollTop += scroller.scrollHeight - oldHeight;
      preserveScrollHeightRef.current = null;
    } else if (shouldScrollRef.current && !isLoadingHistory) {
      scroller.scrollTop = scroller.scrollHeight;
      shouldScrollRef.current = false;
      nearBottomRef.current = true;
    }
  }, [activeId, isLoadingHistory, messageStore]);

  const onMessageScroll = useCallback(() => {
    const scroller = messageScrollerRef.current;
    if (!scroller) return;
    nearBottomRef.current = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120;
    if (nearBottomRef.current) setNewMessagesAvailable(false);
  }, []);

  const markActiveRead = useCallback(async (conversationId: string) => {
    if (readInFlightRef.current.has(conversationId) || readDoneRef.current.has(conversationId)) return;
    readInFlightRef.current.add(conversationId);
    try {
      const update = await request((token) => adminChatApi.markRead(token, conversationId));
      applyChatUpdate(update);
      readDoneRef.current.add(conversationId);
    } catch (error) {
      setHistoryError(getChatError(error, 'Không thể đánh dấu hội thoại đã đọc.'));
    } finally {
      readInFlightRef.current.delete(conversationId);
    }
  }, [applyChatUpdate, request]);

  useEffect(() => {
    if (!activeId || !activeConversation || isLoadingHistory || activeConversation.isReadByAdmin) return;
    const markIfVisible = () => {
      if (document.visibilityState === 'visible') void markActiveRead(activeId);
    };
    markIfVisible();
    document.addEventListener('visibilitychange', markIfVisible);
    return () => document.removeEventListener('visibilitychange', markIfVisible);
  }, [activeConversation, activeId, isLoadingHistory, markActiveRead]);

  const ensureHumanSupport = useCallback((conversationId: string): Promise<ChatUpdate> => {
    const ongoing = supportRequestsRef.current.get(conversationId);
    if (ongoing) return ongoing;
    const current = conversationsRef.current.find((item) => item.id === conversationId)
      ?? (activeConversation?.id === conversationId ? activeConversation : undefined);
    if (!current) return Promise.reject(new Error('Không tìm thấy hội thoại để tiếp nhận.'));
    if (current.mode !== 'AI_AUTO') return Promise.resolve({
      conversation: current,
      message: null,
      supportReason: null,
    });

    setSupportBusyId(conversationId);
    const operation = request((token) => adminChatApi.beginHumanSupport(token, conversationId))
      .then((update) => {
        applyChatUpdate(update);
        return update;
      })
      .catch(async (error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 409) {
          try {
            const latest = await request((token) => adminChatApi.getConversation(token, conversationId));
            applyConversation(latest);
          } catch (refreshError) {
            setSendingError(getChatError(refreshError));
          }
        }
        setSendingError(getChatError(error, 'Không thể tiếp nhận hội thoại. Bản nháp vẫn được giữ.'));
        throw error;
      })
      .finally(() => {
        supportRequestsRef.current.delete(conversationId);
        setSupportBusyId((currentId) => currentId === conversationId ? null : currentId);
      });
    supportRequestsRef.current.set(conversationId, operation);
    return operation;
  }, [activeConversation, applyChatUpdate, applyConversation, request]);

  const changeDraft = useCallback((conversationId: string, value: string) => {
    setDrafts((current) => ({ ...current, [conversationId]: value.slice(0, 8000) }));
    setSendingError(null);
    if (value.trim() && activeConversation?.id === conversationId && activeConversation.mode === 'AI_AUTO') {
      void ensureHumanSupport(conversationId).catch(() => undefined);
    }
  }, [activeConversation, ensureHumanSupport]);

  const sendMessage = useCallback(async () => {
    if (!activeId || !activeConversation || isSending || supportBusyId === activeId) return;
    const submittedDraft = (drafts[activeId] ?? '').trim();
    if (!submittedDraft) return;
    let activeMode = activeConversation.mode;
    if (activeMode === 'AI_AUTO') {
      try {
        const takeover = await ensureHumanSupport(activeId);
        activeMode = takeover.conversation.mode;
      } catch {
        return;
      }
      if (activeMode === 'AI_AUTO') {
        setSendingError('Hội thoại chưa được tiếp nhận. Bản nháp vẫn được giữ.');
        return;
      }
    }
    setIsSending(true);
    setSendingError(null);
    setUncertainSend(false);
    const startedAt = Date.now();
    try {
      const update = await request((token) => adminChatApi.sendMessage(token, activeId, {
        content: submittedDraft,
        productVariantId: null,
        attachmentUrl: null,
      }));
      applyChatUpdate(update);
      if (update.message && (drafts[activeId] ?? '').trim() === submittedDraft) {
        setDrafts((current) => ({ ...current, [activeId]: '' }));
      }
      if (!update.message) {
        setUncertainSend(true);
        setSendingError('Máy chủ chưa xác nhận tin nhắn đã lưu. Đang đối chiếu lịch sử; không tự gửi lại.');
      }
    } catch (error) {
      if (axios.isAxiosError(error) && (!error.response || error.code === 'ECONNABORTED')) {
        setUncertainSend(true);
        try {
          const result = await request((token) => adminChatApi.getMessages(token, activeId, 1, pageSize));
          const existing = messageStoreRef.current[activeId] ?? [];
          const merged = mergeMessages(existing, result.items);
          messageStoreRef.current = { ...messageStoreRef.current, [activeId]: merged };
          setMessageStore((current) => ({ ...current, [activeId]: merged }));
          const matched = result.items.some((message) =>
            message.senderRole.toUpperCase() === 'ADMIN'
            && message.senderId === accountId
            && message.content === submittedDraft
            && Date.parse(message.sentAt) >= startedAt - 60_000,
          );
          if (matched) {
            if ((drafts[activeId] ?? '').trim() === submittedDraft) {
              setDrafts((current) => ({ ...current, [activeId]: '' }));
            }
            setUncertainSend(false);
            setSendingError('Đã tìm thấy tin nhắn trong lịch sử; không gửi lại để tránh trùng.');
          } else {
            setSendingError('Chưa xác định được tin nhắn đã lưu hay chưa. Bản nháp được giữ lại; hãy kiểm tra lịch sử trước khi quyết định gửi lại.');
          }
        } catch (reconcileError) {
          setSendingError(`Chưa xác định được kết quả gửi. ${getChatError(reconcileError, 'Không thể đối chiếu lịch sử.')}`);
        }
      } else {
        setSendingError(getChatError(error, 'Không thể gửi tin nhắn. Bản nháp vẫn được giữ.'));
        if (axios.isAxiosError(error) && error.response?.status === 409) {
          try {
            await synchronizeActiveConversation(activeId);
          } catch (refreshError) {
            setHistoryError(getChatError(refreshError));
          }
        }
        if (axios.isAxiosError(error) && error.response?.status === 404) void refreshList(true);
      }
    } finally {
      setIsSending(false);
    }
  }, [accountId, activeConversation, activeId, applyChatUpdate, drafts, ensureHumanSupport, isSending, refreshList, request, supportBusyId, synchronizeActiveConversation]);

  const endHumanSupport = useCallback(async () => {
    if (!activeId) return;
    setIsEndingSupport(true);
    setSendingError(null);
    try {
      const update = await request((token) => adminChatApi.endHumanSupport(token, activeId));
      applyChatUpdate(update);
      setShowEndSupportModal(false);
      setNotice({ message: 'Đã kết thúc hỗ trợ. Hội thoại đã được chuyển về AI_AUTO.' });
    } catch (error) {
      setSendingError(getChatError(error, 'Không thể kết thúc hỗ trợ.'));
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        try {
          await synchronizeActiveConversation(activeId);
        } catch (refreshError) {
          setHistoryError(getChatError(refreshError));
        }
      }
    } finally {
      setIsEndingSupport(false);
    }
  }, [activeId, applyChatUpdate, request, synchronizeActiveConversation]);

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let connection: HubConnection | null = null;
    const startConnection = async () => {
      setConnectionStatus('connecting');
      setConnectionError(null);
      try {
        const hubUrl = new URL('/hubs/chat', new URL(import.meta.env.VITE_API_BASE_URL?.trim() || '/api/v1', window.location.origin)).toString();
        connection = new HubConnectionBuilder()
          .withUrl(hubUrl, { accessTokenFactory: () => getCurrentAccessToken() ?? '' })
          .withAutomaticReconnect()
          .build();
        connection.on('ChatUpdated', (update: ChatUpdate) => {
          if (!disposed) applyChatUpdateRef.current(update);
        });
        connection.on('SupportRequested', (update: ChatUpdate) => {
          if (disposed || !isChatUpdate(update)) return;
          applyChatUpdateRef.current(update);
        });
        connection.onreconnecting(() => {
          if (!disposed) setConnectionStatus('reconnecting');
        });
        connection.onreconnected(async () => {
          if (disposed) return;
          setConnectionStatus('connected');
          try {
            await handleReconnectSyncRef.current();
          } catch (error) {
            setNotice({ message: getChatError(error, 'Đã kết nối lại nhưng không thể đồng bộ hội thoại.'), error: true });
          }
        });
        connection.onclose((error) => {
          if (disposed) return;
          setConnectionStatus('disconnected');
          if (error) setConnectionError('Kết nối chat đã ngắt. Hãy thử kết nối lại.');
        });
        connectionRef.current = connection;
        await connection.start();
        if (disposed) {
          await connection.stop();
          return;
        }
        setConnectionStatus('connected');
        setConnectionError(null);
      } catch (error) {
        if (disposed) return;
        if (connection && isUnauthorized(error)) {
          try {
            await request((token) => adminChatApi.listConversations(token, 1, 1));
            if (disposed) return;
            await connection.start();
            if (!disposed) {
              setConnectionStatus('connected');
              setConnectionError(null);
            }
            return;
          } catch (retryError) {
            if (disposed) return;
            setConnectionStatus('disconnected');
            setConnectionError(getChatError(retryError, 'Không thể xác thực kết nối chat. Vui lòng đăng nhập lại.'));
            return;
          }
        }
        setConnectionStatus('disconnected');
        setConnectionError(getChatError(error, 'Không thể kết nối chat. Hãy thử kết nối lại.'));
      }
    };
    void startConnection();
    return () => {
      disposed = true;
      const current = connection;
      connectionRef.current = null;
      if (current && current.state !== HubConnectionState.Disconnected) void current.stop();
    };
  }, [connectionAttempt, enabled, request]);

  useEffect(() => () => {
    const current = connectionRef.current;
    connectionRef.current = null;
    if (current && current.state !== HubConnectionState.Disconnected) void current.stop();
    supportRequestsRef.current.clear();
    readInFlightRef.current.clear();
  }, []);

  const contactId = canManage ? activeConversation?.customerId : undefined;
  const { data: activeCustomer } = useQuery({
    queryKey: ['admin-chat-customer', accountId, contactId],
    enabled: enabled && Boolean(contactId),
    queryFn: () => request((token) => usersService.getUser(token, contactId!)),
    staleTime: 5 * 60 * 1000,
  });
  const visibleConversations = useMemo(() => {
    return conversations.filter((conversation) => {
      const filterMatches = filter === 'ALL'
        || (filter === 'UNREAD' ? !conversation.isReadByAdmin : conversation.mode === filter);
      if (!filterMatches) return false;
      if (!deferredSearch) return true;
      const name = customerLabel(conversation);
      return `${name} ${conversation.customerId} ${conversation.lastMessage ?? ''}`.toLocaleLowerCase('vi').includes(deferredSearch);
    });
  }, [conversations, deferredSearch, filter]);
  const activeMessages = activeId ? messageStore[activeId] ?? [] : [];
  const currentDraft = activeId ? drafts[activeId] ?? '' : '';
  const isTakingOver = Boolean(activeId && supportBusyId === activeId);
  const canSend = Boolean(
    activeConversation
    && currentDraft.trim()
    && !isSending
    && !isTakingOver
    && activeConversation.mode !== 'AI_AUTO',
  );
  const customerLabelValue = activeConversation
    ? customerLabel(activeConversation)
    : '';

  const setConnectionRetry = () => setConnectionAttempt((attempt) => attempt + 1);
  const closeActiveConversation = () => {
    detailRequestRef.current += 1;
    activeIdRef.current = null;
    setActiveId(null);
    setActiveConversation(null);
    setHistoryError(null);
    setSendingError(null);
    setNewMessagesAvailable(false);
  };

  return (
    <main className="p-3 sm:p-5 lg:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">Chat tư vấn</h1>
          <p className="mt-1 text-xs text-slate-500">Lọc và tìm kiếm chỉ áp dụng trên các hội thoại đã tải.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${connectionStatus === 'connected' ? 'bg-emerald-50 text-emerald-700' : connectionStatus === 'reconnecting' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
            {connectionStatus === 'connected'
              ? <Wifi className="h-4 w-4" aria-hidden="true" />
              : connectionStatus === 'disconnected'
                ? <WifiOff className="h-4 w-4" aria-hidden="true" />
                : <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            {connectionLabel(connectionStatus)}
          </span>
          <button type="button" onClick={() => void refreshList(true)} className={`${secondaryClass} !min-h-10 !px-3`} aria-label="Tải lại danh sách hội thoại">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Làm mới</span>
          </button>
        </div>
      </div>

      {connectionError && (
        <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>{connectionError}</span>
          <button type="button" onClick={setConnectionRetry} className="font-semibold underline underline-offset-4">Kết nối lại</button>
        </div>
      )}

      <div className="grid min-h-[560px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:h-[calc(100dvh-146px)] lg:grid-cols-[minmax(280px,320px)_minmax(0,1fr)_minmax(230px,270px)]">
        <AdminConversationList
          activeId={activeId}
          conversations={conversations}
          search={search}
          setSearch={setSearch}
          filter={filter}
          setFilter={setFilter}
          isLoadingList={isLoadingList}
          listError={listError}
          refreshList={refreshList}
          visibleConversations={visibleConversations}
          openConversation={openConversation}
          hasNextPage={hasNextPage}
          isLoadingMore={isLoadingMore}
          loadMoreConversations={loadMoreConversations}
        />

        <section className={`relative min-h-[560px] min-w-0 flex-col bg-[#f7f8fb] ${activeId ? 'flex' : 'hidden lg:flex'}`} aria-label="Nội dung hội thoại">
          {activeConversation ? (
            <>
              <header className="flex min-h-[68px] items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button type="button" onClick={closeActiveConversation} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden" aria-label="Quay lại danh sách hội thoại">
                    <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700"><UserRound className="h-5 w-5" aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-slate-900">{customerLabelValue}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${modeStyles[activeConversation.mode] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{modeLabels[activeConversation.mode] ?? activeConversation.mode}</span>
                      {activeConversation.mode === 'HUMAN_ACTIVE' && <span className="text-[10px] text-slate-500">Đang được hỗ trợ bởi nhân viên</span>}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {activeConversation.mode === 'AI_AUTO' && (
                    <button type="button" onClick={() => void ensureHumanSupport(activeConversation.id).catch(() => undefined)} disabled={supportBusyId === activeConversation.id} className={`${primaryClass} !min-h-10 !px-3 !text-xs`}>
                      <Headset className="h-4 w-4" aria-hidden="true" />
                      {supportBusyId === activeConversation.id ? 'Đang tiếp nhận…' : 'Tiếp nhận hỗ trợ'}
                    </button>
                  )}
                  {(activeConversation.mode === 'HUMAN_WAITING' || activeConversation.mode === 'HUMAN_ACTIVE') && (
                    <button type="button" onClick={() => setShowEndSupportModal(true)} disabled={isEndingSupport} className={`${secondaryClass} !min-h-10 !border-red-200 !px-3 !text-xs !text-red-700 hover:!bg-red-50`}>
                      Kết thúc hỗ trợ
                    </button>
                  )}
                  <button type="button" onClick={() => setCustomerInfoOpen((value) => !value)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden" aria-label="Thông tin khách hàng" aria-expanded={customerInfoOpen}>
                    <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </header>

              {historyError && <div className="px-4 pt-3"><InlineChatError message={historyError} retry={() => void synchronizeActiveConversation(activeConversation.id).catch((error) => setHistoryError(getChatError(error)))} /></div>}

              <div ref={messageScrollerRef} onScroll={onMessageScroll} className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5">
                {messageHasOlder[activeConversation.id] && (
                  <div className="mb-4 flex justify-center">
                    <button type="button" onClick={() => void loadOlderMessages()} disabled={isLoadingOlder} className={`${secondaryClass} !min-h-9 !px-3 !text-xs`}>
                      {isLoadingOlder && <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                      {isLoadingOlder ? 'Đang tải tin cũ…' : 'Tải tin cũ hơn'}
                    </button>
                  </div>
                )}
                {isLoadingHistory && activeMessages.length === 0
                  ? <LoadingState />
                  : activeMessages.length === 0
                    ? <EmptyState title="Chưa có tin nhắn" description="Nội dung mới từ khách hàng sẽ xuất hiện tại đây." />
                    : <div className="mx-auto flex max-w-3xl flex-col gap-3">
                      {activeMessages.map((message) => (
                        <MessageBubble key={message.id} message={message} />
                      ))}
                    </div>}
              </div>
              {newMessagesAvailable && (
                <div className="absolute bottom-28 left-1/2 z-10 -translate-x-1/2">
                  <button type="button" onClick={() => { shouldScrollRef.current = true; setNewMessagesAvailable(false); }} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-slate-900 px-4 text-xs font-semibold text-white shadow-lg">
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />Tin nhắn mới
                  </button>
                </div>
              )}

              <div className="border-t border-slate-200 bg-white p-3 sm:p-4">
                {sendingError && <p role="alert" className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs leading-5 text-red-800">{sendingError}</p>}
                {uncertainSend && <p className="mb-2 text-xs text-amber-800">Kết quả gửi chưa xác định. Đối chiếu lịch sử trước khi gửi lại; không tự gửi lặp.</p>}
                {activeConversation.mode === 'AI_AUTO' && (
                  <p className="mb-2 text-xs text-slate-500">Bắt đầu nhập sẽ tiếp nhận hỗ trợ và dừng phản hồi AI trước khi gửi tin.</p>
                )}
                <AdminChatComposer
          sendMessage={sendMessage}
          currentDraft={currentDraft}
          changeDraft={changeDraft}
          activeConversation={activeConversation}
          canSend={canSend}
          isSending={isSending}
        />
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Enter để gửi · Shift+Enter xuống dòng</span>
                  <span>{currentDraft.length}/8000</span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex min-h-[560px] flex-1 items-center justify-center p-8">
              <EmptyState title="Chọn một hội thoại" description="Chọn hội thoại trong danh sách để xem lịch sử, sản phẩm và trạng thái hỗ trợ." />
            </div>
          )}
        </section>

        <aside className={`${activeId ? (customerInfoOpen ? 'block' : 'hidden') : 'hidden'} border-l border-slate-200 bg-white lg:block`} aria-label="Thông tin khách hàng">
          {activeConversation ? (
            <div className="h-full overflow-y-auto p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">Thông tin</h2>
                <button type="button" onClick={() => setCustomerInfoOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Đóng thông tin khách hàng"><X className="h-4 w-4" aria-hidden="true" /></button>
              </div>
              <div className="mt-5 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600"><UserRound className="h-5 w-5" aria-hidden="true" /></span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{customerLabelValue}</p>
                  <p className="mt-0.5 break-all text-[11px] text-slate-500">Mã khách: {activeConversation.customerId}</p>
                </div>
              </div>
              {activeCustomer?.email && <p className="mt-4 break-all text-xs text-slate-600">{activeCustomer.email}</p>}
              {activeCustomer?.phone && <p className="mt-2 text-xs text-slate-600">{activeCustomer.phone}</p>}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Hội thoại</h3>
                <p className="mt-2 break-all text-xs text-slate-700">ID: {activeConversation.id}</p>
                <p className="mt-2 text-xs text-slate-600">Cập nhật: {dateText(activeConversation.updatedAt)}</p>
                <p className="mt-2 text-xs text-slate-600">Revision: {activeConversation.revision}</p>
              </div>
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Sản phẩm</h3>
                {activeMessages.some((message) => message.productVariantId) ? (
                  <ul className="mt-2 space-y-2">
                    {[...new Set(activeMessages.map((message) => message.productVariantId).filter((value): value is string => Boolean(value)))].map((variantId) => (
                      <li key={variantId} className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                        <span className="block font-semibold">Biến thể được hỏi</span>
                        <span className="mt-1 block break-all text-slate-500">{variantId}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-xs text-slate-500">Chưa có biến thể sản phẩm trong tin nhắn đã tải.</p>}
                <p className="mt-3 text-[11px] leading-5 text-slate-400">Backend hiện chưa cung cấp tra cứu sản phẩm theo mã biến thể.</p>
              </div>
            </div>
          ) : (
            historyError && requestedConversationId ? (
              <div className="m-auto max-w-lg p-5">
                <InlineChatError
                  message={historyError}
                  retry={() => {
                    setHistoryError(null);
                    void request((token) => adminChatApi.getConversation(token, requestedConversationId))
                      .then((conversation) => openConversation(conversation))
                      .catch((error: unknown) => setHistoryError(getChatError(error, 'Không thể mở hội thoại từ thông báo.')));
                  }}
                />
              </div>
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-center text-xs text-slate-400">Thông tin khách hàng và sản phẩm sẽ hiển thị tại đây.</div>
            )
          )}
        </aside>
      </div>

      {notice && <Notice message={notice.message} error={notice.error} onClose={() => setNotice(null)} />}

      {showEndSupportModal && (
        <AdminModal
          title="Kết thúc hỗ trợ?"
          description="Hội thoại sẽ trở về AI_AUTO. AI chỉ xử lý tin nhắn khách gửi mới sau khi bạn kết thúc; bản nháp hiện tại sẽ không được gửi."
          busy={isEndingSupport}
          onClose={() => setShowEndSupportModal(false)}
        >
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowEndSupportModal(false)} disabled={isEndingSupport} className={secondaryClass}>Tiếp tục hỗ trợ</button>
            <button type="button" onClick={() => void endHumanSupport()} disabled={isEndingSupport} className={`${primaryClass} !bg-red-600 hover:!bg-red-700`}>
              {isEndingSupport && <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
              Kết thúc hỗ trợ
            </button>
          </div>
        </AdminModal>
      )}
    </main>
  );
}

export function ChatManagementPage() {
  const [accountId, setAccountId] = useState(() => getSavedUserProfile()?.id ?? null);
  useEffect(() => {
    const syncAccount = () => setAccountId(getSavedUserProfile()?.id ?? null);
    window.addEventListener(authSessionUpdatedEvent, syncAccount);
    window.addEventListener('storage', syncAccount);
    return () => {
      window.removeEventListener(authSessionUpdatedEvent, syncAccount);
      window.removeEventListener('storage', syncAccount);
    };
  }, []);

  return accountId
    ? <ChatManagementForAccount key={accountId} />
    : <div className="p-6"><EmptyState title="Đăng nhập để xem hội thoại" description="Phiên đăng nhập không còn hoạt động. Đăng nhập lại để tiếp tục." /></div>;
}
