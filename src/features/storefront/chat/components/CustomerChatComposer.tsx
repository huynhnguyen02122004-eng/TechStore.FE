import type { KeyboardEvent } from 'react';
import { LoaderCircle, Send, X } from 'lucide-react';
import type { ChatProductContext } from '../chatEvents';

interface Props {
  submitComposer: () => void;
  selectedProductContext: ChatProductContext | null;
  setSelectedProductContext: (value: ChatProductContext | null) => void;
  setSelectedProductVariantId: (value: string | null) => void;
  draft: string;
  setDraft: (value: string) => void;
  setSavedNotice: (value: boolean) => void;
  messageLimit: number;
  handleComposerKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  composerDisabled: boolean;
  isSending: boolean;
}

export function CustomerChatComposer({
  submitComposer,
  selectedProductContext,
  setSelectedProductContext,
  setSelectedProductVariantId,
  draft,
  setDraft,
  setSavedNotice,
  messageLimit,
  handleComposerKeyDown,
  composerDisabled,
  isSending,
}: Props) {
  return (
    <form
      className="customer-chat-composer"
      onSubmit={(event) => { event.preventDefault(); submitComposer(); }}
    >
      {selectedProductContext && (
        <div className="customer-chat-selected-product">
          {selectedProductContext.imageUrl && (
            <img src={selectedProductContext.imageUrl} alt="" />
          )}
          <span>
            <strong>{selectedProductContext.productName}</strong>
            {selectedProductContext.variantName ? (
              <small>{selectedProductContext.variantName}</small>
            ) : (
              <small>
                Chưa chọn cấu hình.{' '}
                <a href={`/product/${encodeURIComponent(selectedProductContext.productId)}`}>
                  Chọn cấu hình
                </a>
              </small>
            )}
          </span>
          <button
            type="button"
            aria-label="Bỏ sản phẩm đang quan tâm"
            onClick={() => {
              setSelectedProductContext(null);
              setSelectedProductVariantId(null);
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <label className="sr-only" htmlFor="customer-chat-draft">Tin nhắn</label>
      <textarea
        id="customer-chat-draft"
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value.slice(0, messageLimit));
          setSavedNotice(false);
        }}
        onKeyDown={handleComposerKeyDown}
        placeholder={composerDisabled ? 'Bắt đầu hoặc mở hội thoại để nhắn tin' : 'Nhập tin nhắn…'}
        maxLength={messageLimit}
        rows={2}
        disabled={composerDisabled}
      />
      <div className="customer-chat-composer-footer">
        <span>{draft.length}/{messageLimit} · Enter gửi, Shift+Enter xuống dòng</span>
        <button
          type="submit"
          aria-label="Gửi tin nhắn"
          title="Gửi"
          disabled={!draft.trim() || draft.trim().length > messageLimit || isSending || composerDisabled}
        >
          {isSending
            ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            : <Send className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
    </form>
  );
}
