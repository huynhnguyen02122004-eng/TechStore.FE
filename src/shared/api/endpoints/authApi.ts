import { httpClient } from '../httpClient';
import type { AuthResponse, LoginRequest, RegisterRequest, UserProfile } from '../dto/auth.dto';

export const authService = {
  getCurrentUser: async (token: string): Promise<UserProfile> => {
    const response = await httpClient.get<UserProfile>('/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await httpClient.post('/auth/register', data);
    return response.data;
  },
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await httpClient.post('/auth/login', data);
    return response.data;
  },
  logout: async (token: string): Promise<void> => {
    await httpClient.post('/auth/logout', undefined, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};
