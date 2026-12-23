import { ENV, resolveMediaUrl } from '../config/env';
import { tokenStorage } from '../storage/tokenStorage';
import {
  AuthTokens,
  ChangePasswordPayload,
  LoginPayload,
  OtpType,
  RegisterPayload,
  ResetPasswordPayload,
  UpdateProfilePayload,
  UserProfile,
  VerifyOtpPayload,
} from '../types/auth';
import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import { mapUserProfile, unwrapApiData, withNotFoundFallback } from './mappers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

export interface MobileImageFile {
  uri: string;
  name?: string;
  type?: string;
}

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthTokens> {
    const res = await apiClient.post(API_ENDPOINTS.AUTH.LOGIN, {
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      authType: payload.authType ?? 'EMAIL_PASSWORD',
    });
    return unwrapApiData<AuthTokens>(res);
  },

  async register(payload: RegisterPayload): Promise<{ message?: string; userId?: string }> {
    const res = await apiClient.post(API_ENDPOINTS.AUTH.REGISTER, {
      ...payload,
      email: payload.email.trim().toLowerCase(),
    });
    return unwrapApiData<{ message?: string; userId?: string }>(res);
  },

  async verifyOtp(
    payload: VerifyOtpPayload,
  ): Promise<AuthTokens & { resetToken?: string; message?: string }> {
    const res = await apiClient.post(API_ENDPOINTS.AUTH.VERIFY_OTP, {
      email: payload.email.trim().toLowerCase(),
      otp: payload.otp.trim(),
      otpType: payload.otpType,
    });
    const outer = unwrapApiData<AnyRecord>(res);
    const inner =
      outer?.data && typeof outer.data === 'object' ? (outer.data as AnyRecord) : outer;

    const resetToken =
      typeof outer === 'string'
        ? outer
        : typeof inner === 'string'
          ? inner
          : inner?.resetToken || outer?.resetToken;

    return {
      ...(outer as AuthTokens),
      ...(typeof inner === 'object' && inner ? inner : {}),
      resetToken,
    };
  },

  async resendOtp(email: string, otpType: OtpType): Promise<{ message?: string }> {
    const res = await apiClient.post(API_ENDPOINTS.AUTH.RESEND_OTP, {
      email: email.trim().toLowerCase(),
      otpType,
    });
    return unwrapApiData<{ message?: string }>(res);
  },

  async forgotPassword(email: string): Promise<{ message?: string }> {
    const res = await apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, {
      email: email.trim().toLowerCase(),
    });
    return unwrapApiData<{ message?: string }>(res);
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<{ message?: string }> {
    const res = await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
      resetToken: payload.resetToken,
      newPassword: payload.newPassword,
      confirmPassword: payload.confirmPassword,
    });
    return unwrapApiData<{ message?: string }>(res);
  },

  async logout(allSessions = false): Promise<void> {
    const [refreshToken, token] = await Promise.all([
      tokenStorage.getRefreshToken(),
      tokenStorage.getAccessToken(),
    ]);
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT, {
      refreshToken,
      token,
      allSessions,
    });
  },

  async getMe(): Promise<UserProfile> {
    const res = await withNotFoundFallback(
      () => apiClient.get(API_ENDPOINTS.USER.ME),
      () => apiClient.get(API_ENDPOINTS.USER.ME_FALLBACK),
    );
    return mapUserProfile(unwrapApiData<AnyRecord>(res));
  },

  async updateMe(payload: UpdateProfilePayload): Promise<UserProfile> {
    const cleanPayload: AnyRecord = {};
    if (payload.fullName !== undefined) cleanPayload.fullName = payload.fullName.trim();
    if (payload.userName !== undefined) cleanPayload.userName = payload.userName.trim();
    if (payload.bio !== undefined) cleanPayload.bio = payload.bio.trim();
    if (payload.phoneNumber !== undefined) cleanPayload.phoneNumber = payload.phoneNumber.trim();
    if (payload.avatarObjectKey !== undefined && !payload.avatarObjectKey.startsWith('file://')) {
      cleanPayload.avatarObjectKey = payload.avatarObjectKey.trim();
    }
    if (payload.avatarUrl !== undefined && !payload.avatarUrl.startsWith('file://')) {
      cleanPayload.avatarUrl = payload.avatarUrl.trim();
    }

    const res = await withNotFoundFallback(
      () => apiClient.patch(API_ENDPOINTS.USER.ME, cleanPayload),
      () => apiClient.patch(API_ENDPOINTS.USER.ME_FALLBACK, cleanPayload),
    );
    return mapUserProfile(unwrapApiData<AnyRecord>(res));
  },

  async getAvatarPresignedUrl(
    filename: string,
    contentType: string,
  ): Promise<{ uploadUrl?: string; objectKey?: string; avatarUrl?: string }> {
    const body = { filename: filename || 'avatar.jpg', contentType: contentType || 'image/jpeg' };
    const res = await withNotFoundFallback(
      () => apiClient.post(API_ENDPOINTS.USER.AVATAR_PRESIGNED, body),
      () => apiClient.post(API_ENDPOINTS.USER.AVATAR_PRESIGNED_FALLBACK, body),
    );
    return unwrapApiData(res);
  },

  async uploadAvatarMultipart(
    file: MobileImageFile,
  ): Promise<{ avatarUrl?: string; objectKey?: string; avatarObjectKey?: string }> {
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      name: file.name || 'avatar.jpg',
      type: file.type || 'image/jpeg',
    } as unknown as Blob);

    const res = await withNotFoundFallback(
      () => apiClient.post(API_ENDPOINTS.USER.AVATAR_MULTIPART, formData),
      () => apiClient.post(API_ENDPOINTS.USER.AVATAR_MULTIPART_FALLBACK, formData),
    );
    return unwrapApiData(res);
  },

  /**
   * Tải ảnh đại diện lên MinIO Pre-signed URL (không gửi Authorization) và fallback sang multipart backend nếu cần.
   */
  async uploadAvatar(file: MobileImageFile): Promise<UserProfile> {
    const filename = file.name || `avatar-${Date.now()}.jpg`;
    const contentType = file.type || 'image/jpeg';

    let avatarUrl = '';
    let objectKey = '';

    try {
      const presigned = await this.getAvatarPresignedUrl(filename, contentType);
      const rawUploadUrl = presigned?.uploadUrl ? resolveMediaUrl(presigned.uploadUrl) || presigned.uploadUrl : '';
      const isSigned =
        Boolean(rawUploadUrl) &&
        (rawUploadUrl.includes('X-Amz-Signature=') ||
          rawUploadUrl.includes('Signature=') ||
          rawUploadUrl.includes('sig=') ||
          rawUploadUrl.includes('?'));

      if (isSigned && rawUploadUrl) {
        const localRes = await fetch(file.uri);
        const blob = await localRes.blob();
        const putRes = await fetch(rawUploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': contentType },
          body: blob,
        });
        if (putRes.ok && (presigned?.avatarUrl || presigned?.objectKey)) {
          avatarUrl =
            presigned?.avatarUrl ||
            `${ENV.MINIO_PUBLIC_URL}/${ENV.MINIO_BUCKET}/${presigned.objectKey}`;
          objectKey = presigned?.objectKey || '';
        }
      }
    } catch {
      // Fallback sang multipart upload qua backend
    }

    if (!objectKey && !avatarUrl) {
      const fallbackData = await this.uploadAvatarMultipart(file);
      avatarUrl = fallbackData?.avatarUrl || '';
      objectKey = fallbackData?.objectKey || fallbackData?.avatarObjectKey || '';
    }

    return this.updateMe({
      avatarObjectKey: objectKey || avatarUrl,
      avatarUrl: avatarUrl || resolveMediaUrl(objectKey),
    });
  },

  async changePassword(payload: ChangePasswordPayload): Promise<{ message?: string }> {
    const body = {
      currentPassword: payload.currentPassword,
      newPassword: payload.newPassword,
      confirmPassword: payload.confirmPassword || payload.newPassword,
    };
    const res = await withNotFoundFallback(
      () => apiClient.post(API_ENDPOINTS.USER.CHANGE_PASSWORD, body),
      () => apiClient.post(API_ENDPOINTS.USER.CHANGE_PASSWORD_FALLBACK, body),
    );
    return unwrapApiData<{ message?: string }>(res);
  },
};
