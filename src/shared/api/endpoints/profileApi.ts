import { httpClient } from '../httpClient';
import type { ChangePasswordRequest, CustomerProfile, UpdateProfileRequest } from '../dto/profile.dto';

const withToken = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

export const profileService = {
  getProfile: async (token: string): Promise<CustomerProfile> => {
    const { data } = await httpClient.get<CustomerProfile>('/profile', withToken(token));
    return data;
  },
  updateProfile: async (token: string, payload: UpdateProfileRequest): Promise<CustomerProfile | null> => {
    const { data } = await httpClient.put<CustomerProfile>('/profile', payload, withToken(token));
    return data ?? null;
  },
  changePassword: async (token: string, payload: ChangePasswordRequest): Promise<void> => {
    await httpClient.put('/profile/change-password', payload, withToken(token));
  },
};
