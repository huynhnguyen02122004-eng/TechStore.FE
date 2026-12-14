export interface ChatProductContext {
  productId: string;
  productVariantId: string | null;
  productName: string;
  variantName: string | null;
  imageUrl: string | null;
}

export const openCustomerChatEvent = 'techstore-open-customer-chat';

export function openCustomerChat(product?: ChatProductContext) {
  window.dispatchEvent(new CustomEvent<ChatProductContext | undefined>(openCustomerChatEvent, { detail: product }));
}
