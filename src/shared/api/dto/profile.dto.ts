export interface CustomerProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  status: number;
  roles: string[];
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}
