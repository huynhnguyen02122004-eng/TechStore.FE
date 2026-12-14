import { httpClient } from '../httpClient';
import type { PagedResult } from '../dto/catalog.dto';
import type { CreateSupplierRequest, SupplierResponse, SuppliersQuery, UpdateSupplierRequest } from '../dto/suppliers.dto';

const authorization = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

export const suppliersApi = {
  list: async (token: string, params: SuppliersQuery) =>
    (await httpClient.get<PagedResult<SupplierResponse>>('/suppliers', { ...authorization(token), params })).data,
  get: async (token: string, id: string) =>
    (await httpClient.get<SupplierResponse>(`/suppliers/${encodeURIComponent(id)}`, authorization(token))).data,
  create: async (token: string, body: CreateSupplierRequest) =>
    (await httpClient.post<SupplierResponse>('/suppliers', body, authorization(token))).data,
  update: async (token: string, id: string, body: UpdateSupplierRequest) =>
    (await httpClient.put<SupplierResponse>(`/suppliers/${encodeURIComponent(id)}`, body, authorization(token))).data,
  deactivate: async (token: string, id: string): Promise<void> => {
    await httpClient.delete(`/suppliers/${encodeURIComponent(id)}`, authorization(token));
  },
};
