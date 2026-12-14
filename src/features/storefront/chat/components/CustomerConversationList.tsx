import { formatMessageTime } from '../customerMessagePresentation';
import { ArrowLeft, Plus } from 'lucide-react';
import type { ConversationResponse } from '../../../../shared/api/dto/chat.dto';

interface Props {
  setConversationListOpen: (value: boolean) => void;
  startNewConversation: () => Promise<void>;
  isCustomer: boolean;
  loadingConversation: boolean;
  conversations: ConversationResponse[];
  activeConversationId: string | null;
  loadConversation: (conversationId: string, keepProductContext?: boolean) => Promise<void>;
}

export function CustomerConversationList({
  setConversationListOpen,
  startNewConversation,
  isCustomer,
  loadingConversation,
  conversations,
  activeConversationId,
  loadConversation,
}: Props) {
  return (
    <div className="customer-chat-conversation-list">
      <button
        type="button"
        className="customer-chat-back"
        onClick={() => setConversationListOpen(false)}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại hội thoại
      </button>
      <button
        type="button"
        className="customer-chat-new-conversation"
        onClick={() => void startNewConversation()}
        disabled={!isCustomer || loadingConversation}
      >
        <Plus className="h-4 w-4" aria-hidden="true" /> Bắt đầu hội thoại mới
      </button>
      <div className="customer-chat-conversation-items">
        {conversations.length === 0 ? (
          <p className="customer-chat-empty-list">Chưa có hội thoại nào.</p>
        ) : conversations.map((conversation) => (
          <button
            type="button"
            key={conversation.id}
            className={`customer-chat-conversation-item ${conversation.id === activeConversationId ? 'active' : ''}`}
            onClick={() => void loadConversation(conversation.id)}
          >
            <span className="customer-chat-conversation-mode">
              {conversation.mode === 'HUMAN_ACTIVE'
                ? 'Đang được tư vấn'
                : conversation.mode === 'HUMAN_WAITING'
                  ? 'Đang chờ tư vấn viên'
                  : 'Trợ lý AI'}
            </span>
            <span className="customer-chat-conversation-preview">{conversation.lastMessage || 'Chưa có tin nhắn'}</span>
            <time>{formatMessageTime(conversation.updatedAt)}</time>
          </button>
        ))}
      </div>
    </div>
  );
}
