export type ChatConversationMode = 'AI_AUTO' | 'HUMAN_WAITING' | 'HUMAN_ACTIVE' | string;
export type ChatSenderRole = 'CUSTOMER' | 'AI' | 'ADMIN' | 'SYSTEM' | string;

export interface ConversationResponse {
  id: string;
  customerId: string;
  customerName: string;
  mode: ChatConversationMode;
  lastMessage: string | null;
  isReadByAdmin: boolean;
  updatedAt: string;
  revision: number;
}

export interface ChatMessageResponse {
  id: string;
  conversationId: string;
  senderId: string | null;
  senderRole: ChatSenderRole;
  content: string;
  productVariantId: string | null;
  attachmentUrl: string | null;
  sentAt: string;
}

export interface ChatUpdate {
  conversation: ConversationResponse;
  message: ChatMessageResponse | null;
  supportReason: string | null;
}

export interface ChatPagedResult<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface SendChatMessageRequest {
  content: string;
  productVariantId: string | null;
  attachmentUrl: string | null;
}
