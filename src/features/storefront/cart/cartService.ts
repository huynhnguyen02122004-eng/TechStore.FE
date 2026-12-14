import axios from 'axios';
import { cartApi, type CartResponse } from '../../../shared/api/endpoints/cartApi';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';

export type { CartItemResponse, CartResponse } from '../../../shared/api/endpoints/cartApi';

export const cartUpdatedEvent = 'techstore-cart-updated';

export function getCartApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;

  const responseBody = error.response?.data;
  if (responseBody && typeof responseBody === 'object') {
    const body = responseBody as Record<string, unknown>;
    for (const key of ['detail', 'message', 'title']) {
      if (typeof body[key] === 'string' && body[key].trim()) return body[key];
    }
  }

  if (error.response) return `${fallback} (HTTP ${error.response.status}).`;
  return `${fallback} Không thể kết nối tới API giỏ hàng.`;
}

export function getInactiveProductCartError(error: unknown, productName?: string): string | null {
  if (!axios.isAxiosError(error) || error.response?.status !== 404) return null;
  const body = error.response.data && typeof error.response.data === 'object'
    ? error.response.data as Record<string, unknown>
    : {};
  const detail = [body.detail, body.message, body.title].find((value): value is string => typeof value === 'string');
  if (!detail?.toLocaleLowerCase().includes('ngừng kinh doanh')) return null;
  const name = productName || (typeof body.productName === 'string' ? body.productName : 'trong giỏ hàng');
  return `Sản phẩm ${name} đã ngừng kinh doanh. Vui lòng xóa khỏi giỏ hàng để tiếp tục thanh toán.`;
}

export function notifyCartUpdated() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(cartUpdatedEvent));
}

export async function getAccountCart(token: string, signal?: AbortSignal): Promise<CartResponse> {
  return retryWithRefreshedSession(token, (validToken) => cartApi.getCart(validToken, signal));
}

export async function addAccountCartItem(
  token: string,
  variantId: string,
  quantity: number,
): Promise<CartResponse> {
  const cart = await retryWithRefreshedSession(token, (validToken) =>
    cartApi.addItem(validToken, { variantId, quantity }),
  );
  notifyCartUpdated();
  return cart;
}

export async function addOrIncrementAccountCartItem(
  token: string,
  variantId: string,
  quantity: number,
  loadedCart?: CartResponse,
): Promise<CartResponse> {
  const cart = loadedCart ?? await getAccountCart(token);
  const existingItem = (cart.items ?? []).find((item) => item.variantId === variantId);
  if (existingItem) {
    return updateAccountCartItem(token, variantId, existingItem.quantity + quantity);
  }
  return addAccountCartItem(token, variantId, quantity);
}

export async function updateAccountCartItem(
  token: string,
  variantId: string,
  quantity: number,
): Promise<CartResponse> {
  const cart = await retryWithRefreshedSession(token, (validToken) =>
    cartApi.updateItem(validToken, variantId, { quantity }),
  );
  notifyCartUpdated();
  return cart;
}

export async function removeAccountCartItem(token: string, variantId: string): Promise<void> {
  await retryWithRefreshedSession(token, (validToken) => cartApi.removeItem(validToken, variantId));
  notifyCartUpdated();
}

export async function getCartItemCount(token: string | null): Promise<number> {
  if (!token) return 0;
  const cart = await getAccountCart(token);
  const totalQuantity = Number(cart.totalQuantity);
  if (Number.isFinite(totalQuantity)) return totalQuantity;
  return Array.isArray(cart.items)
    ? cart.items.reduce((total, item) => total + (Number.isFinite(item.quantity) ? item.quantity : 0), 0)
    : 0;
}
