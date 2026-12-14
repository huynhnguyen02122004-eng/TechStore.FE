import type { ChatMessageResponse } from '../../../../shared/api/dto/chat.dto';
import type { ChatProductContext } from '../chatEvents';
import { formatMessageTime, getMessageRoleLabel, isSafeAttachmentUrl } from '../customerMessagePresentation';

interface Props {
  message: ChatMessageResponse;
  messageIndex: number;
  messages: ChatMessageResponse[];
  productContexts: Record<string, ChatProductContext>;
  isSending: boolean;
  activeMode?: string;
  sendMessage: (content?: string, variantId?: string | null) => Promise<void>;
  requestHuman: () => Promise<void>;
}

export function CustomerChatMessage({
  message,
  messageIndex,
  messages,
  productContexts,
  isSending,
  activeMode,
  sendMessage,
  requestHuman,
}: Props) {
  const role = message.senderRole.toUpperCase();
  const isSystem = role === 'SYSTEM';
  const isOwn = role === 'CUSTOMER';
  const product = message.productVariantId
    ? productContexts[message.productVariantId]
    : undefined;
  const canRetry = isSystem && /AI tạm thời chưa thể trả lời/i.test(message.content);
  const failedQuestion = canRetry
    ? [...messages.slice(0, messageIndex)].reverse().find(
        (previous) => previous.senderRole.toUpperCase() === 'CUSTOMER',
      )
    : undefined;
  return (
    <article
      key={message.id}
      className={`customer-chat-message ${isOwn ? 'own' : isSystem ? 'system' : 'other'}`}
    >
      {isSystem ? (
        <div className="customer-chat-system-note">
          <p>{message.content}</p>
          <time>{formatMessageTime(message.sentAt)}</time>
          {canRetry && (
            <div className="customer-chat-system-actions">
              <button
                type="button"
                onClick={() => failedQuestion && void sendMessage(
                  failedQuestion.content,
                  failedQuestion.productVariantId,
                )}
                disabled={isSending || !failedQuestion}
              >
                Gửi lại câu hỏi
              </button>
              {activeMode === 'AI_AUTO' && (
                <button type="button" onClick={() => void requestHuman()}>
                  Gặp tư vấn viên
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="customer-chat-bubble">
          {!isOwn && <span className="customer-chat-sender">{getMessageRoleLabel(role) || 'Tư vấn'}</span>}
          {product && (
            <div className="customer-chat-product-card">
              {product.imageUrl && <img src={product.imageUrl} alt="" />}
              <span>
                <strong>{product.productName}</strong>
                {product.variantName && <small>{product.variantName}</small>}
              </span>
            </div>
          )}
          {isSafeAttachmentUrl(message.attachmentUrl) && (
            <a href={message.attachmentUrl} target="_blank" rel="noreferrer" className="customer-chat-image-link">
              <img src={message.attachmentUrl} alt="Ảnh đính kèm trong tin nhắn" />
            </a>
          )}
          <p>{message.content}</p>
          <time>{formatMessageTime(message.sentAt)}</time>
        </div>
      )}
    </article>
  );
}
