export type UserRole = 'ROLE_STUDENT' | 'ROLE_GUEST' | 'ROLE_INSTRUCTOR' | 'ROLE_ADMIN';

export type OtpType = 'REGISTER' | 'LOGIN_MFA' | 'PASSWORD_RESET';

export interface UserProfile {
  id: string;
  userId?: string;
  fullName: string;
  userName?: string;
  email: string;
  phoneNumber?: string;
  bio?: string;
  avatarUrl?: string;
  avatarObjectKey?: string;
  tierLabel?: string;
  status?: string;
  lastLoginAt?: string;
  totalStudyHours?: number;
  studySeconds?: number;
  roles: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType?: string;
  mfaRequired?: boolean;
  requiresMfa?: boolean;
  userId?: string;
  status?: string;
  roles?: string[];
  lastLoginAt?: string;
  message?: string;
  user?: Partial<UserProfile>;
}

export interface LoginPayload {
  email: string;
  password: string;
  authType?: 'EMAIL_PASSWORD';
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
  otpType: OtpType;
}

export interface ResetPasswordPayload {
  email?: string;
  resetToken: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  userName?: string;
  bio?: string;
  phoneNumber?: string;
  avatarObjectKey?: string;
  avatarUrl?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface PurchaseHistoryItem {
  id: string;
  courseTitle: string;
  purchasedAt: string;
  amountLabel: string;
}
