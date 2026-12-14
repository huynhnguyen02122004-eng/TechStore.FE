import {
  pageSize,
  messageLimit,
  replyWaitMs,
  type ConnectionStatus,
  type WaitingReply,
  getCustomerId,
  getHubUrl,
  mergeConversationIntoList,
  describeConnection,
  isNetworkError,
  isUnauthorizedHubError,
} from './customerChatHelpers';
import { CustomerChatComposer } from './components/CustomerChatComposer';
import { CustomerConversationList } from './components/CustomerConversationList';
import { CustomerChatMessage } from './components/CustomerChatMessage';
import { mergeConversation, mergeMessages } from '../../../shared/chat/chatState';
import axios from 'axios';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { HubConnection } from '@microsoft/signalr';
import { useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Check,
  ChevronDown,
  Headset,
  LoaderCircle,
  MessageCircle,
  Minimize2,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { authSessionUpdatedEvent, getCurrentAccessToken } from '../../../shared/auth/authSession';
import { chatService, getChatProblemMessage } from '../../../shared/api/endpoints/chatApi';
import type { ChatMessageResponse, ChatUpdate, ConversationResponse } from '../../../shared/api/dto/chat.dto';
import { openCustomerChatEvent, type ChatProductContext } from './chatEvents';
import './customer-chat.css';

export function CustomerChatWidget() {
  const location = useLocation();
  const hideFloatingChat = location.pathname.startsWith('/product/');
  const [, setAuthVersion] = useState(0);
  const customerId = getCustomerId();
  const accountEpochRef = useRef(0);
  const [conversations, setConversations] = useState<ConversationResponse[]>([]);
  const [messageCacheByConversation, setMessageCacheByConversation] = useState<
    Record<string, ChatMessageResponse[]>
  >({});
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeConversation, setActiveConversation] = useState<ConversationResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessageResponse[]>([]);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [nextMessagePage, setNextMessagePage] = useState(2);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [conversationListOpen, setConversationListOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isRequestingHuman, setIsRequestingHuman] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uncertainSend, setUncertainSend] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [waitingReply, setWaitingReply] = useState<WaitingReply | null>(null);
  const [replyWaitExpired, setReplyWaitExpired] = useState(false);
  const [productContexts, setProductContexts] = useState<Record<string, ChatProductContext>>({});
  const [selectedProductContext, setSelectedProductContext] = useState<ChatProductContext | null>(null);
  const [selectedProductVariantId, setSelectedProductVariantId] = useState<string | null>(null);

  const activeConversationIdRef = useRef<string | null>(null);
  const messageCacheRef = useRef<Record<string, ChatMessageResponse[]>>({});
  const messageScrollerRef = useRef<HTMLDivElement | null>(null);
  const savedScrollTopRef = useRef(0);
  const isNearBottomRef = useRef(true);
  const shouldScrollToBottomRef = useRef(false);
  const preserveScrollRef = useRef<{ top: number; height: number } | null>(null);
  const updateHandlerRef = useRef<(update: ChatUpdate) => void>(() => undefined);
  const reconnectHandlerRef = useRef<() => Promise<void>>(async () => undefined);
  const requestRetryRef = useRef<(() => void) | null>(null);
  const replyTimerRef = useRef<number | null>(null);

  const clearChatState = useCallback(() => {
    setConversations([]);
    setMessageCacheByConversation({});
    messageCacheRef.current = {};
    setActiveConversationId(null);
    activeConversationIdRef.current = null;
    setActiveConversation(null);
    setMessages([]);
    setHasOlderMessages(false);
    setNextMessagePage(2);
    setDraft('');
    setWaitingReply(null);
    setReplyWaitExpired(false);
    setUncertainSend(null);
    setSavedNotice(false);
    setIsSending(false);
    setIsRequestingHuman(false);
    setLoadingConversation(false);
    setLoadingOlder(false);
    setProductContexts({});
    setSelectedProductContext(null);
    setSelectedProductVariantId(null);
    setChatError(null);
    setNotice(null);
  }, []);

  const refreshConversationList = useCallback(async () => {
    const accountEpoch = accountEpochRef.current;
    const token = getCurrentAccessToken();
    if (!token || !customerId) return;
    const page = await chatService.listConversations(token, 1, pageSize);
    if (accountEpoch !== accountEpochRef.current) return;
    setConversations((current) => page.items.reduce(mergeConversationIntoList, current));
  }, [customerId]);

  useEffect(() => {
    messageCacheRef.current = messageCacheByConversation;
  }, [messageCacheByConversation]);

  const refreshActiveConversation = useCallback(async (conversationId: string) => {
    const accountEpoch = accountEpochRef.current;
    const token = getCurrentAccessToken();
    if (!token) throw new Error('Phiên đăng nhập đã kết thúc.');
    const [conversation, page] = await Promise.all([
      chatService.getConversation(token, conversationId),
      chatService.getMessages(token, conversationId, 1, pageSize),
    ]);
    if (accountEpoch !== accountEpochRef.current || activeConversationIdRef.current !== conversationId) return;
    setActiveConversation((current) => mergeConversation(current ?? undefined, conversation));
    setConversations((current) => mergeConversationIntoList(current, conversation));
    setMessageCacheByConversation((current) => ({
      ...current,
      [conversationId]: mergeMessages(current[conversationId] ?? [], page.items),
    }));
    setMessages((current) => mergeMessages(current, page.items));
    setHasOlderMessages(page.hasNextPage);
    setNextMessagePage(2);
    if (isNearBottomRef.current) shouldScrollToBottomRef.current = true;
  }, []);

  const applyChatUpdate = useCallback((update: ChatUpdate) => {
    const incoming = update.conversation;
    setConversations((current) => mergeConversationIntoList(current, incoming));
    if (update.message) {
      setMessageCacheByConversation((current) => ({
        ...current,
        [incoming.id]: mergeMessages(current[incoming.id] ?? [], [update.message as ChatMessageResponse]),
      }));
    }
    if (activeConversationIdRef.current === incoming.id) {
      setActiveConversation((current) => mergeConversation(current ?? undefined, incoming));
      if (update.message) {
        if (isNearBottomRef.current) shouldScrollToBottomRef.current = true;
        setMessages((current) => mergeMessages(current, [update.message as ChatMessageResponse]));
        if (
          waitingReply?.conversationId === incoming.id &&
          ['AI', 'SYSTEM'].includes(update.message.senderRole.toUpperCase()) &&
          Date.parse(update.message.sentAt) >= waitingReply.sentAt - 60_000
        ) {
          setWaitingReply(null);
          setReplyWaitExpired(false);
        }
      }
    }
    if (update.supportReason) setNotice(update.supportReason);
  }, [waitingReply]);

  useEffect(() => {
    updateHandlerRef.current = applyChatUpdate;
  }, [applyChatUpdate]);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  const loadConversation = useCallback(async (conversationId: string, keepProductContext = false) => {
    const accountEpoch = accountEpochRef.current;
    activeConversationIdRef.current = conversationId;
    savedScrollTopRef.current = 0;
    isNearBottomRef.current = true;
    if (!keepProductContext) {
      setSelectedProductContext(null);
      setSelectedProductVariantId(null);
    }
    setActiveConversationId(conversationId);
    setActiveConversation(null);
    setMessages(messageCacheRef.current[conversationId] ?? []);
    setChatError(null);
    setNotice(null);
    setUncertainSend(null);
    setConversationListOpen(false);
    setLoadingConversation(true);
    shouldScrollToBottomRef.current = true;
    if (customerId) localStorage.setItem(`techstore-chat-last:${customerId}`, conversationId);
    try {
      await refreshActiveConversation(conversationId);
    } catch (error) {
      if (accountEpoch === accountEpochRef.current) {
        setChatError(getChatProblemMessage(error, 'Không thể tải hội thoại.'));
      }
    } finally {
      if (accountEpoch === accountEpochRef.current && activeConversationIdRef.current === conversationId) {
        setLoadingConversation(false);
      }
    }
  }, [customerId, refreshActiveConversation]);

  const reloadAfterReconnect = useCallback(async () => {
    await refreshConversationList();
    const conversationId = activeConversationIdRef.current;
    if (conversationId) await refreshActiveConversation(conversationId);
  }, [refreshActiveConversation, refreshConversationList]);

  useEffect(() => {
    reconnectHandlerRef.current = reloadAfterReconnect;
  }, [reloadAfterReconnect]);

  useEffect(() => {
    let currentCustomerId = customerId;
    const refreshAuth = () => {
      const nextCustomerId = getCustomerId();
      if (nextCustomerId !== currentCustomerId) {
        if (currentCustomerId) localStorage.removeItem(`techstore-chat-last:${currentCustomerId}`);
        if (nextCustomerId) localStorage.removeItem(`techstore-chat-last:${nextCustomerId}`);
        currentCustomerId = nextCustomerId;
        accountEpochRef.current += 1;
        clearChatState();
        setConnectionStatus('disconnected');
        setConnectionError(null);
      }
      setAuthVersion((version) => version + 1);
    };
    window.addEventListener(authSessionUpdatedEvent, refreshAuth);
    window.addEventListener('storage', refreshAuth);
    return () => {
      window.removeEventListener(authSessionUpdatedEvent, refreshAuth);
      window.removeEventListener('storage', refreshAuth);
    };
  }, [clearChatState, customerId]);

  useEffect(() => {
    if (!customerId) return;
    let active = true;

    const loadInitialConversations = async () => {
      try {
        const token = getCurrentAccessToken();
        if (!token) return;
        const page = await chatService.listConversations(token, 1, pageSize);
        if (!active) return;
        setConversations((current) => page.items.reduce(mergeConversationIntoList, current));
        const savedId = localStorage.getItem(`techstore-chat-last:${customerId}`);
        const chosen = page.items.find((item) => item.id === savedId) ?? page.items[0];
        if (chosen) await loadConversation(chosen.id);
      } catch (error) {
        if (active) setChatError(getChatProblemMessage(error, 'Không thể tải danh sách hội thoại.'));
      }
    };

    void loadInitialConversations();
    return () => {
      active = false;
    };
  }, [customerId, loadConversation]);

  useEffect(() => {
    if (!customerId || !getCurrentAccessToken()) return;

    let disposed = false;
    const connectionAccountEpoch = accountEpochRef.current;
    let connection: HubConnection | null = null;
    const createConnection = async () => {
      const { HubConnectionBuilder } = await import('@microsoft/signalr');
      if (disposed || connectionAccountEpoch !== accountEpochRef.current) return null;
      const created = new HubConnectionBuilder()
        .withUrl(getHubUrl(), {
          accessTokenFactory: () => getCurrentAccessToken() ?? '',
        })
        .withAutomaticReconnect()
        .build();
      connection = created;
      created.on('ChatUpdated', (update: ChatUpdate) => {
        if (connectionAccountEpoch === accountEpochRef.current) updateHandlerRef.current(update);
      });
      created.onreconnecting(() => {
        if (!disposed && connectionAccountEpoch === accountEpochRef.current) {
          setConnectionStatus('reconnecting');
          setConnectionError(null);
        }
      });
      created.onreconnected(async () => {
        if (disposed || connectionAccountEpoch !== accountEpochRef.current) return;
        setConnectionStatus('connected');
        setConnectionError(null);
        try {
          await reconnectHandlerRef.current();
        } catch (error) {
          setChatError(getChatProblemMessage(error, 'Đã kết nối lại nhưng không thể đồng bộ hội thoại.'));
        }
      });
      created.onclose((error) => {
        if (disposed || connectionAccountEpoch !== accountEpochRef.current) return;
        setConnectionStatus('disconnected');
        if (error) setConnectionError('Kết nối chat đã ngắt. Hãy thử kết nối lại.');
      });
      return created;
    };

    const start = async () => {
      setConnectionStatus('connecting');
      try {
        const activeConnection = connection ?? await createConnection();
        if (!activeConnection || disposed || connectionAccountEpoch !== accountEpochRef.current) return;
        await activeConnection.start();
        if (!disposed && connectionAccountEpoch === accountEpochRef.current) {
          setConnectionStatus('connected');
          setConnectionError(null);
        }
      } catch (error) {
        if (disposed || connectionAccountEpoch !== accountEpochRef.current) return;
        const activeConnection = connection;
        if (activeConnection && isUnauthorizedHubError(error)) {
          const currentToken = getCurrentAccessToken();
          if (currentToken) {
            try {
              await chatService.listConversations(currentToken, 1, 1);
              if (disposed || connectionAccountEpoch !== accountEpochRef.current) return;
              await activeConnection.start();
              if (!disposed && connectionAccountEpoch === accountEpochRef.current) {
                setConnectionStatus('connected');
                setConnectionError(null);
              }
              return;
            } catch (refreshError) {
              if (!disposed && connectionAccountEpoch === accountEpochRef.current) {
                setConnectionStatus('disconnected');
                setConnectionError(getChatProblemMessage(
                  refreshError,
                  'Không thể xác thực kết nối chat. Vui lòng đăng nhập lại.',
                ));
              }
              return;
            }
          }
        }
        if (!disposed && connectionAccountEpoch === accountEpochRef.current) {
          setConnectionStatus('disconnected');
          setConnectionError('Chưa thể kết nối chat. Bạn vẫn có thể tải lịch sử hoặc thử kết nối lại.');
        }
      }
    };

    requestRetryRef.current = () => {
      if (!connection || connection.state === 'Disconnected') void start();
    };
    void start();

    return () => {
      disposed = true;
      requestRetryRef.current = null;
      connection?.off('ChatUpdated');
      if (connection) void connection.stop();
    };
  }, [customerId]);

  useEffect(() => {
    const handler = (event: Event) => {
      const product = (event as CustomEvent<ChatProductContext | undefined>).detail;
      setSelectedProductContext(product ?? null);
      setSelectedProductVariantId(product?.productVariantId ?? null);
      if (product?.productVariantId) {
        setProductContexts((current) => ({
          ...current,
          [product.productVariantId as string]: product,
        }));
      }
      setConversationListOpen(false);
      setMinimized(false);
      setPanelOpen(true);
    };
    window.addEventListener(openCustomerChatEvent, handler);
    return () => window.removeEventListener(openCustomerChatEvent, handler);
  }, []);

  useEffect(() => {
    if (!panelOpen) return;
    const viewport = window.visualViewport;
    const updateViewport = () => {
      document.documentElement.style.setProperty(
        '--customer-chat-viewport-height',
        `${viewport?.height ?? window.innerHeight}px`,
      );
      document.documentElement.style.setProperty(
        '--customer-chat-viewport-top',
        `${viewport?.offsetTop ?? 0}px`,
      );
    };
    updateViewport();
    viewport?.addEventListener('resize', updateViewport);
    viewport?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);
    return () => {
      viewport?.removeEventListener('resize', updateViewport);
      viewport?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
      document.documentElement.style.removeProperty('--customer-chat-viewport-height');
      document.documentElement.style.removeProperty('--customer-chat-viewport-top');
    };
  }, [panelOpen]);

  useEffect(() => {
    if (!waitingReply) {
      if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
      return;
    }
    replyTimerRef.current = window.setTimeout(() => setReplyWaitExpired(true), replyWaitMs);
    return () => {
      if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
    };
  }, [waitingReply]);

  useLayoutEffect(() => {
    const scroller = messageScrollerRef.current;
    if (!scroller) return;
    const preserve = preserveScrollRef.current;
    if (preserve) {
      preserveScrollRef.current = null;
      window.requestAnimationFrame(() => {
        scroller.scrollTop = preserve.top + (scroller.scrollHeight - preserve.height);
      });
    } else if (shouldScrollToBottomRef.current) {
      shouldScrollToBottomRef.current = false;
      scroller.scrollTop = scroller.scrollHeight;
    }
  }, [messages]);

  useLayoutEffect(() => {
    if (!panelOpen || minimized || conversationListOpen) return;
    const scroller = messageScrollerRef.current;
    if (!scroller) return;
    if (shouldScrollToBottomRef.current) {
      shouldScrollToBottomRef.current = false;
      scroller.scrollTop = scroller.scrollHeight;
    } else {
      scroller.scrollTop = savedScrollTopRef.current;
    }
    isNearBottomRef.current =
      scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120;
  }, [panelOpen, minimized, conversationListOpen]);

  const activeMode = activeConversation?.mode?.toUpperCase();
  const isCustomer = Boolean(customerId);

  const startNewConversation = async () => {
    const accountEpoch = accountEpochRef.current;
    const token = getCurrentAccessToken();
    if (!token || !customerId) {
      setChatError('Vui lòng đăng nhập bằng tài khoản khách hàng để bắt đầu chat.');
      return;
    }
    setChatError(null);
    setLoadingConversation(true);
    try {
      const conversation = await chatService.createConversation(token);
      if (accountEpoch !== accountEpochRef.current) return;
      setConversations((current) => mergeConversationIntoList(current, conversation));
      await loadConversation(conversation.id, true);
      setPanelOpen(true);
    } catch (error) {
      if (accountEpoch === accountEpochRef.current) {
        setChatError(getChatProblemMessage(error, 'Không thể tạo hội thoại mới.'));
      }
    } finally {
      if (accountEpoch === accountEpochRef.current) setLoadingConversation(false);
    }
  };

  const sendMessage = async (explicitContent?: string, explicitVariantId?: string | null) => {
    const accountEpoch = accountEpochRef.current;
    const content = (explicitContent ?? draft).trim();
    const conversationId = activeConversationIdRef.current;
    const token = getCurrentAccessToken();
    if (!content || content.length > messageLimit || !conversationId || !token || isSending) return;

    const sentAt = Date.now();
    const variantId = explicitVariantId === undefined
      ? selectedProductVariantId
      : explicitVariantId;
    const startingMode = activeConversation?.mode.toUpperCase();
    setIsSending(true);
    setChatError(null);
    setNotice(null);
    setUncertainSend(null);
    setSavedNotice(false);
    setReplyWaitExpired(false);
    shouldScrollToBottomRef.current = true;
    if (startingMode === 'AI_AUTO') setWaitingReply({ conversationId, sentAt });

    try {
      const update = await chatService.sendMessage(token, conversationId, {
        content,
        productVariantId: variantId,
        attachmentUrl: null,
      });
      if (accountEpoch !== accountEpochRef.current) return;
      applyChatUpdate(update);
      if (update.message) {
        setDraft((current) => current.trim() === content ? '' : current);
        setSavedNotice(true);
      } else {
        setUncertainSend('Máy chủ đã nhận yêu cầu nhưng chưa trả về tin nhắn để xác nhận. Nội dung được giữ lại; hãy tải lại lịch sử trước khi gửi lại.');
      }
    } catch (error) {
      if (accountEpoch !== accountEpochRef.current) return;
      setWaitingReply((current) => current?.sentAt === sentAt ? null : current);
      setReplyWaitExpired(false);
      if (isNetworkError(error)) {
        setUncertainSend('Chưa rõ tin nhắn đã được lưu hay chưa. Đang đối chiếu lịch sử hội thoại…');
        try {
          const latest = await chatService.getMessages(token, conversationId, 1, pageSize);
          if (accountEpoch !== accountEpochRef.current) return;
          if (activeConversationIdRef.current === conversationId) {
            setMessageCacheByConversation((current) => ({
              ...current,
              [conversationId]: mergeMessages(current[conversationId] ?? [], latest.items),
            }));
            setMessages((current) => mergeMessages(current, latest.items));
            const matchingMessage = latest.items.find((message) =>
              message.senderRole.toUpperCase() === 'CUSTOMER' &&
              message.content === content &&
              message.productVariantId === variantId &&
              Date.parse(message.sentAt) >= sentAt - 60_000,
            );
            if (matchingMessage) {
              setDraft((current) => current.trim() === content ? '' : current);
              setUncertainSend(null);
              setSavedNotice(true);
            } else {
              setUncertainSend('Chưa tìm thấy tin nhắn trong lịch sử. Nội dung vẫn được giữ lại; hãy kiểm tra rồi chủ động gửi lại nếu cần.');
            }
          }
        } catch (reconcileError) {
          if (accountEpoch !== accountEpochRef.current) return;
          setUncertainSend(
            `Chưa thể xác định kết quả gửi. ${getChatProblemMessage(reconcileError, 'Hãy tải lại lịch sử trước khi gửi lại.')}`,
          );
        }
      } else {
        setChatError(getChatProblemMessage(error, 'Không thể gửi tin nhắn.'));
        if (axios.isAxiosError(error) && error.response?.status === 409) {
          try {
            await refreshActiveConversation(conversationId);
          } catch (refreshError) {
            if (accountEpoch === accountEpochRef.current) {
              setChatError(getChatProblemMessage(refreshError, 'Không thể tải lại trạng thái hội thoại.'));
            }
          }
        }
      }
    } finally {
      if (accountEpoch === accountEpochRef.current) setIsSending(false);
    }
  };

  const loadOlderMessages = async () => {
    const accountEpoch = accountEpochRef.current;
    const conversationId = activeConversationIdRef.current;
    const token = getCurrentAccessToken();
    const scroller = messageScrollerRef.current;
    if (!conversationId || !token || !scroller || loadingOlder || !hasOlderMessages) return;
    const previousPosition = { top: scroller.scrollTop, height: scroller.scrollHeight };
    setLoadingOlder(true);
    try {
      const page = await chatService.getMessages(token, conversationId, nextMessagePage, pageSize);
      if (accountEpoch !== accountEpochRef.current || activeConversationIdRef.current !== conversationId) return;
      preserveScrollRef.current = previousPosition;
      setMessageCacheByConversation((current) => ({
        ...current,
        [conversationId]: mergeMessages(current[conversationId] ?? [], page.items),
      }));
      setMessages((current) => mergeMessages(current, page.items));
      setHasOlderMessages(page.hasNextPage);
      setNextMessagePage((current) => current + 1);
    } catch (error) {
      if (accountEpoch === accountEpochRef.current) {
        setChatError(getChatProblemMessage(error, 'Không thể tải tin cũ hơn.'));
      }
    } finally {
      if (accountEpoch === accountEpochRef.current) setLoadingOlder(false);
    }
  };

  const requestHuman = async () => {
    const accountEpoch = accountEpochRef.current;
    const conversationId = activeConversationIdRef.current;
    const token = getCurrentAccessToken();
    if (!conversationId || !token || activeMode !== 'AI_AUTO' || isRequestingHuman) return;
    setIsRequestingHuman(true);
    setChatError(null);
    try {
      const update = await chatService.requestHuman(token, conversationId);
      if (accountEpoch !== accountEpochRef.current) return;
      applyChatUpdate(update);
      setWaitingReply(null);
      setReplyWaitExpired(false);
    } catch (error) {
      if (accountEpoch !== accountEpochRef.current) return;
      setChatError(getChatProblemMessage(error, 'Không thể yêu cầu tư vấn viên.'));
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        try {
          await refreshActiveConversation(conversationId);
        } catch (refreshError) {
          if (accountEpoch === accountEpochRef.current) {
            setChatError(getChatProblemMessage(refreshError, 'Không thể tải lại trạng thái hội thoại.'));
          }
        }
      }
    } finally {
      if (accountEpoch === accountEpochRef.current) setIsRequestingHuman(false);
    }
  };

  const refreshStatus = async () => {
    const accountEpoch = accountEpochRef.current;
    const conversationId = activeConversationIdRef.current;
    if (!conversationId) {
      try {
        await refreshConversationList();
      } catch (error) {
        if (accountEpoch === accountEpochRef.current) {
          setChatError(getChatProblemMessage(error, 'Không thể tải danh sách hội thoại.'));
        }
      }
      return;
    }
    setLoadingConversation(true);
    try {
      await refreshActiveConversation(conversationId);
    } catch (error) {
      if (accountEpoch === accountEpochRef.current) {
        setChatError(getChatProblemMessage(error, 'Không thể tải lại trạng thái hội thoại.'));
      }
    } finally {
      if (accountEpoch === accountEpochRef.current) setLoadingConversation(false);
    }
  };

  const submitComposer = () => {
    void sendMessage();
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submitComposer();
    }
  };

  const handleMessageScroll = () => {
    const scroller = messageScrollerRef.current;
    if (scroller) {
      savedScrollTopRef.current = scroller.scrollTop;
      isNearBottomRef.current =
        scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120;
    }
  };

  const connectionIcon = connectionStatus === 'connected'
    ? <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
    : connectionStatus === 'connecting' || connectionStatus === 'reconnecting'
      ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      : <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />;

  const modeLabel = activeMode === 'HUMAN_ACTIVE'
    ? 'Đang được tư vấn'
    : activeMode === 'HUMAN_WAITING'
      ? 'Đang chờ tư vấn viên'
      : activeConversationId
        ? 'Trợ lý AI'
        : 'Chat tư vấn TechStore';

  const userNeedsLogin = !getCurrentAccessToken() || !isCustomer;
  const composerDisabled = !isCustomer || !activeConversationId || !activeConversation || loadingConversation;

  const startFromBubble = () => {
    setPanelOpen(true);
    setMinimized(false);
    setChatError(null);
  };

  return (
    <div className="customer-chat-root">
      {minimized && !hideFloatingChat && (
        <button
          type="button"
          className="customer-chat-minimized"
          onClick={() => { setMinimized(false); setPanelOpen(true); }}
          aria-label="Mở rộng cửa sổ chat"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          <span>Chat TechStore</span>
          <span className={`customer-chat-connection-dot ${connectionStatus}`} />
        </button>
      )}

      {panelOpen && !minimized && (
        <section className="customer-chat-panel" role="dialog" aria-label="Chat tư vấn TechStore">
          <header className="customer-chat-header">
            <div className="customer-chat-header-title">
              <span className="customer-chat-avatar"><Headset className="h-5 w-5" aria-hidden="true" /></span>
              <div className="min-w-0">
                <h2>{modeLabel}</h2>
                <p className={`customer-chat-connection ${connectionStatus}`}>
                  {connectionIcon}
                  {isCustomer ? describeConnection(connectionStatus) : 'Đăng nhập để chat'}
                </p>
              </div>
            </div>
            <div className="customer-chat-header-actions">
              {activeConversationId && (
                <button
                  type="button"
                  className="customer-chat-icon-button"
                  aria-label="Danh sách hội thoại"
                  title="Danh sách hội thoại"
                  onClick={() => setConversationListOpen((open) => !open)}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="customer-chat-icon-button"
                aria-label="Thu nhỏ chat"
                title="Thu nhỏ"
                onClick={() => setMinimized(true)}
              >
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="customer-chat-icon-button"
                aria-label="Đóng cửa sổ chat"
                title="Đóng"
                onClick={() => { setPanelOpen(false); setMinimized(false); }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {connectionError && (
            <div className="customer-chat-inline-alert" role="status">
              <span>{connectionError}</span>
              <button type="button" onClick={() => requestRetryRef.current?.()}>Thử lại</button>
            </div>
          )}

          {conversationListOpen ? (
            <CustomerConversationList
          setConversationListOpen={setConversationListOpen}
          startNewConversation={startNewConversation}
          isCustomer={isCustomer}
          loadingConversation={loadingConversation}
          conversations={conversations}
          activeConversationId={activeConversationId}
          loadConversation={loadConversation}
        />
          ) : userNeedsLogin ? (
            <div className="customer-chat-welcome">
              <span className="customer-chat-welcome-icon"><Bot className="h-8 w-8" aria-hidden="true" /></span>
              <h3>Xin chào! Bạn cần hỗ trợ?</h3>
              <p>Đăng nhập bằng tài khoản khách hàng để xem lịch sử và trò chuyện với TechStore.</p>
              <a className="customer-chat-primary-link" href="/login">Đăng nhập</a>
            </div>
          ) : !activeConversationId ? (
            <div className="customer-chat-welcome">
              <span className="customer-chat-welcome-icon"><Bot className="h-8 w-8" aria-hidden="true" /></span>
              <h3>TechStore sẵn sàng hỗ trợ</h3>
              <p>Hỏi về sản phẩm hoặc đơn hàng. Trợ lý hiện không tìm kiếm toàn bộ catalog bằng câu hỏi tự do.</p>
              {chatError && <p className="customer-chat-error" role="alert">{chatError}</p>}
              <button
                type="button"
                className="customer-chat-primary-button"
                onClick={() => void startNewConversation()}
                disabled={loadingConversation}
              >
                {loadingConversation ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <MessageCircle className="h-4 w-4" aria-hidden="true" />}
                Bắt đầu trò chuyện
              </button>
              {conversations.length > 0 && (
                <button
                  type="button"
                  className="customer-chat-secondary-button"
                  onClick={() => setConversationListOpen(true)}
                >
                  Xem hội thoại cũ
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="customer-chat-toolbar">
                <button
                  type="button"
                  onClick={() => setConversationListOpen(true)}
                  className="customer-chat-toolbar-action"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Hội thoại
                </button>
                <span className="customer-chat-thread-caption">
                  {loadingConversation ? 'Đang tải…' : `Hội thoại #${activeConversationId.slice(0, 8)}`}
                </span>
                <button
                  type="button"
                  onClick={() => void refreshStatus()}
                  className="customer-chat-toolbar-action"
                  aria-label="Tải lại trạng thái và tin nhắn"
                  title="Tải lại"
                >
                  <RefreshCw className={`h-4 w-4 ${loadingConversation ? 'animate-spin' : ''}`} aria-hidden="true" />
                </button>
              </div>

              {activeMode === 'HUMAN_WAITING' && (
                <div className="customer-chat-mode-banner waiting">
                  <Headset className="h-4 w-4" aria-hidden="true" /> Đang chờ tư vấn viên. Bạn vẫn có thể gửi tin nhắn.
                </div>
              )}
              {activeMode === 'HUMAN_ACTIVE' && (
                <div className="customer-chat-mode-banner active">
                  <Check className="h-4 w-4" aria-hidden="true" /> Nhân viên đang hỗ trợ bạn.
                </div>
              )}

              <div
                className="customer-chat-messages"
                ref={messageScrollerRef}
                onScroll={handleMessageScroll}
                aria-live="polite"
                aria-relevant="additions text"
              >
                {hasOlderMessages && (
                  <button
                    type="button"
                    className="customer-chat-load-older"
                    onClick={() => void loadOlderMessages()}
                    disabled={loadingOlder}
                  >
                    {loadingOlder ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
                    Tải tin cũ hơn
                  </button>
                )}
                {messages.length === 0 && !loadingConversation && (
                  <p className="customer-chat-first-message">Gửi câu hỏi đầu tiên để bắt đầu nhé.</p>
                )}
                {messages.map((message, messageIndex) => (
                  <CustomerChatMessage
                    key={message.id}
                    message={message}
                    messageIndex={messageIndex}
                    messages={messages}
                    productContexts={productContexts}
                    isSending={isSending}
                    activeMode={activeMode}
                    sendMessage={sendMessage}
                    requestHuman={requestHuman}
                  />
                ))}
                {waitingReply?.conversationId === activeConversationId && (
                  <div className="customer-chat-waiting-indicator" role="status">
                    <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Trợ lý AI đang soạn phản hồi…
                  </div>
                )}
              </div>

              {replyWaitExpired && waitingReply?.conversationId === activeConversationId && (
                <div className="customer-chat-slow-reply">
                  <span>Trợ lý chưa phản hồi? Hãy tải lại trạng thái hoặc yêu cầu tư vấn viên.</span>
                  <div>
                    <button type="button" onClick={() => void refreshStatus()}>Tải lại</button>
                    {activeMode === 'AI_AUTO' && <button type="button" onClick={() => void requestHuman()}>Gặp tư vấn viên</button>}
                  </div>
                </div>
              )}

              {activeMode === 'AI_AUTO' ? (
                <div className="customer-chat-human-action">
                  <button type="button" onClick={() => void requestHuman()} disabled={isRequestingHuman}>
                    {isRequestingHuman
                      ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                      : <Headset className="h-4 w-4" aria-hidden="true" />}
                    Gặp tư vấn viên
                  </button>
                </div>
              ) : null}
              {activeMode === 'HUMAN_WAITING' && (
                <p className="customer-chat-human-status">Bạn đã yêu cầu tư vấn viên. Vui lòng chờ nhân viên tiếp nhận.</p>
              )}
              {chatError && <p className="customer-chat-error" role="alert"><AlertCircle className="h-4 w-4" />{chatError}</p>}
              {uncertainSend && <p className="customer-chat-uncertain" role="status">{uncertainSend}</p>}
              {savedNotice && <p className="customer-chat-saved" role="status"><Check className="h-3.5 w-3.5" />Tin nhắn đã được lưu.</p>}
              {notice && <p className="customer-chat-notice" role="status">{notice}</p>}

              <CustomerChatComposer
          submitComposer={submitComposer}
          selectedProductContext={selectedProductContext}
          setSelectedProductContext={setSelectedProductContext}
          setSelectedProductVariantId={setSelectedProductVariantId}
          draft={draft}
          setDraft={setDraft}
          setSavedNotice={setSavedNotice}
          messageLimit={messageLimit}
          handleComposerKeyDown={handleComposerKeyDown}
          composerDisabled={composerDisabled}
          isSending={isSending}
        />
            </>
          )}
        </section>
      )}

      {!hideFloatingChat && !panelOpen && !minimized && (
        <button
          type="button"
          className="customer-chat-launcher"
          onClick={startFromBubble}
          aria-label="Mở chat tư vấn TechStore"
        >
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
          <span>Chat tư vấn</span>
        </button>
      )}
    </div>
  );
}
