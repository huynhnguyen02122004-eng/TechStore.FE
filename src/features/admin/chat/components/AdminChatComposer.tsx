import { LoaderCircle, Send } from 'lucide-react';
import { primaryClass } from '../../../../shared/components/AdminDataUI';
import type { ConversationResponse } from '../../../../shared/api/dto/chat.dto';

interface Props {
  sendMessage: () => Promise<void>;
  currentDraft: string;
  changeDraft: (conversationId: string, value: string) => void;
  activeConversation: ConversationResponse;
  canSend: boolean;
  isSending: boolean;
}

export function AdminChatComposer({
  sendMessage,
  currentDraft,
  changeDraft,
  activeConversation,
  canSend,
  isSending,
}: Props) {
  return (
    <form onSubmit={(event) => { event.preventDefault(); void sendMessage(); }} className="flex items-end gap-2">
      <textarea
        value={currentDraft}
        onChange={(event) => changeDraft(activeConversation.id, event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            void sendMessage();
          }
        }}
        rows={2}
        maxLength={8000}
        aria-label="Nội dung trả lời"
        placeholder={activeConversation.mode === 'AI_AUTO' ? 'Nhập để tiếp nhận hỗ trợ…' : 'Nhập nội dung trả lời…'}
        className="max-h-36 min-h-12 flex-1 resize-y rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm leading-5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
      <button type="submit" disabled={!canSend} className={`${primaryClass} !h-12 !min-h-12 !w-12 !shrink-0 !px-0`} aria-label="Gửi tin nhắn">
        {isSending ? <LoaderCircle className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
      </button>
    </form>
  );
}
