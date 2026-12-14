import { httpClient } from '../httpClient';
import type {
  AdminUser,
  AdminUserDetails,
  PagedUsersResponse,
  UpdateUserRolesRequest,
  UpdateUserStatusRequest,
  UsersQuery,
} from '../dto/users.dto';

const withToken = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

export const usersService = {
  getUsers: async (token: string, query: UsersQuery): Promise<PagedUsersResponse> => {
    const { data } = await httpClient.get<PagedUsersResponse>('/users', { ...withToken(token), params: query });
    return data;
  },
  getUser: async (token: string, id: string): Promise<AdminUserDetails> => {
    const { data } = await httpClient.get<AdminUserDetails>(`/users/${encodeURIComponent(id)}`, withToken(token));
    return data;
  },
  updateStatus: async (token: string, id: string, payload: UpdateUserStatusRequest): Promise<AdminUser> => {
    const { data } = await httpClient.patch<AdminUser>(`/users/${encodeURIComponent(id)}/status`, payload, withToken(token));
    return data;
  },
  updateRoles: async (token: string, id: string, payload: UpdateUserRolesRequest): Promise<AdminUser> => {
    const { data } = await httpClient.put<AdminUser>(`/users/${encodeURIComponent(id)}/roles`, payload, withToken(token));
    return data;
  },
};
