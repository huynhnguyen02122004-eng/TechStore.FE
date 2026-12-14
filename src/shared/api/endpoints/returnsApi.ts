import { httpClient } from '../httpClient';
import type { PagedResult } from '../dto/catalog.dto';
import type { CreateReturnRequest, MyReturnsQuery, ReceiveReturnRequest, RejectReturnRequest, ReturnDetailResponse, ReturnResponse, ReturnsQuery } from '../dto/returns.dto';

const authorization = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });
const path = (id: string) => `/returns/${encodeURIComponent(id)}`;

export const returnsApi = {
  create: async (token: string, body: CreateReturnRequest) =>
    (await httpClient.post<ReturnDetailResponse>('/returns', body, authorization(token))).data,
  myReturns: async (token: string, params: MyReturnsQuery) =>
    (await httpClient.get<PagedResult<ReturnResponse>>('/returns/my-returns', { ...authorization(token), params })).data,
  list: async (token: string, params: ReturnsQuery) =>
    (await httpClient.get<PagedResult<ReturnResponse>>('/returns', { ...authorization(token), params })).data,
  get: async (token: string, id: string) =>
    (await httpClient.get<ReturnDetailResponse>(path(id), authorization(token))).data,
  approve: async (token: string, id: string) =>
    (await httpClient.post<ReturnDetailResponse>(`${path(id)}/approve`, undefined, authorization(token))).data,
  reject: async (token: string, id: string, body: RejectReturnRequest) =>
    (await httpClient.post<ReturnDetailResponse>(`${path(id)}/reject`, body, authorization(token))).data,
  markReturning: async (token: string, id: string) =>
    (await httpClient.post<ReturnDetailResponse>(`${path(id)}/mark-returning`, undefined, authorization(token))).data,
  receive: async (token: string, id: string, body: ReceiveReturnRequest) =>
    (await httpClient.post<ReturnDetailResponse>(`${path(id)}/receive`, body, authorization(token))).data,
  complete: async (token: string, id: string) =>
    (await httpClient.post<ReturnDetailResponse>(`${path(id)}/complete`, undefined, authorization(token))).data,
};
