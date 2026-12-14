import { httpClient } from '../httpClient';
import type { PagedResult } from '../dto/catalog.dto';
import type { CreateGoodsReceiptRequest, GoodsReceiptDetailResponse, GoodsReceiptResponse, GoodsReceiptsQuery, UpdateGoodsReceiptRequest } from '../dto/goodsReceipts.dto';

const authorization = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });
const path = (id: string) => `/goods-receipts/${encodeURIComponent(id)}`;

export const goodsReceiptsApi = {
  list: async (token: string, params: GoodsReceiptsQuery) =>
    (await httpClient.get<PagedResult<GoodsReceiptResponse>>('/goods-receipts', { ...authorization(token), params })).data,
  get: async (token: string, id: string) =>
    (await httpClient.get<GoodsReceiptDetailResponse>(path(id), authorization(token))).data,
  create: async (token: string, body: CreateGoodsReceiptRequest) =>
    (await httpClient.post<GoodsReceiptDetailResponse>('/goods-receipts', body, authorization(token))).data,
  update: async (token: string, id: string, body: UpdateGoodsReceiptRequest) =>
    (await httpClient.put<GoodsReceiptDetailResponse>(path(id), body, authorization(token))).data,
  complete: async (token: string, id: string) =>
    (await httpClient.post<GoodsReceiptDetailResponse>(`${path(id)}/complete`, undefined, authorization(token))).data,
  cancel: async (token: string, id: string): Promise<void> => {
    await httpClient.post(`${path(id)}/cancel`, undefined, authorization(token));
  },
};
