import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, MobileImageFile } from '../api/authApi';
import { extractRolesFromSession, setSessionExpiredListener } from '../api/client';
import { tokenStorage } from '../storage/tokenStorage';
import {
  ChangePasswordPayload,
  LoginPayload,
  OtpType,
  RegisterPayload,
  ResetPasswordPayload,
  UpdateProfilePayload,
  UserProfile,
} from '../types/auth';

export interface LoginOutcome {
  mfaRequired: boolean;
  email: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  login: (payload: LoginPayload) => Promise<LoginOutcome>;
  verifyLoginMfa: (email: string, otp: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  verifyRegisterOtp: (email: string, otp: string) => Promise<void>;
  resendOtp: (email: string, otpType: OtpType) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  verifyPasswordResetOtp: (email: string, otp: string) => Promise<string>;
  resetPassword: (payload: ResetPasswordPayload) => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<UserProfile>;
  uploadAvatar: (file: MobileImageFile) => Promise<UserProfile>;
  changePassword: (payload: ChangePasswordPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mergeUserProfile(base: UserProfile | null, incoming: UserProfile): UserProfile {
  if (!base) return incoming;
  const hasRealName = incoming.fullName && incoming.fullName !== 'Học viên';
  return {
    ...base,
    ...incoming,
    id: incoming.id || base.id,
    userId: incoming.userId || incoming.id || base.userId || base.id,
    fullName: hasRealName ? incoming.fullName : base.fullName || incoming.fullName,
    email: incoming.email || base.email,
    avatarUrl: incoming.avatarUrl || base.avatarUrl,
    avatarObjectKey: incoming.avatarObjectKey || base.avatarObjectKey,
    roles: incoming.roles?.length ? incoming.roles : base.roles ?? ['ROLE_STUDENT'],
    tierLabel: incoming.roles?.length ? incoming.tierLabel : base.tierLabel || incoming.tierLabel,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  const hydrateUserFromTokens = useCallback(
    async (
      accessToken: string,
      refreshToken: string,
      fallbackEmail: string,
      seed?: Partial<UserProfile> & { userId?: string },
    ) => {
      const roles = extractRolesFromSession(accessToken, seed);
      const initialUser: UserProfile = {
        id: seed?.userId || seed?.id || '',
        userId: seed?.userId || seed?.id || '',
        fullName: seed?.fullName || 'Học viên',
        email: seed?.email || fallbackEmail,
        roles: roles.length > 0 ? roles : ['ROLE_STUDENT'],
        tierLabel: 'Học viên',
      };

      await tokenStorage.saveTokens({ accessToken, refreshToken });
      await tokenStorage.saveUser(initialUser);
      setUser(initialUser);

      try {
        const me = await authApi.getMe();
        const merged = mergeUserProfile(initialUser, me);
        await tokenStorage.saveUser(merged);
        setUser(merged);
      } catch {
        // Giữ thông tin từ token nếu getMe tạm lỗi mạng
      }
    },
    [],
  );

  useEffect(() => {
    setSessionExpiredListener(() => {
      setUser(null);
    });

    (async () => {
      let storedUser: UserProfile | null = null;
      try {
        const [cachedUser, token] = await Promise.all([
          tokenStorage.getUser(),
          tokenStorage.getAccessToken(),
        ]);
        storedUser = cachedUser;
        if (token) {
          if (storedUser) setUser(storedUser);
          const me = await authApi.getMe();
          const merged = mergeUserProfile(storedUser, me);
          await tokenStorage.saveUser(merged);
          setUser(merged);
        }
      } catch (err) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (!storedUser || status === 401 || status === 403) {
          await tokenStorage.clearSession();
          setUser(null);
        }
      } finally {
        setIsHydrating(false);
      }
    })();

    return () => setSessionExpiredListener(null);
  }, []);

  const login = useCallback(
    async (payload: LoginPayload): Promise<LoginOutcome> => {
      const cleanEmail = payload.email.trim().toLowerCase();
      const result = await authApi.login({ ...payload, email: cleanEmail });

      if (result?.tokenType === 'MFA_REQUIRED' || result?.mfaRequired || result?.requiresMfa) {
        return { mfaRequired: true, email: cleanEmail };
      }

      if (!result?.accessToken) {
        throw new Error('Không nhận được token đăng nhập từ máy chủ.');
      }

      await hydrateUserFromTokens(result.accessToken, result.refreshToken || '', cleanEmail, {
        userId: result.userId || result.user?.userId || result.user?.id,
        fullName: result.user?.fullName,
        roles: result.roles || result.user?.roles,
      });

      return { mfaRequired: false, email: cleanEmail };
    },
    [hydrateUserFromTokens],
  );

  const verifyLoginMfa = useCallback(
    async (email: string, otp: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const result = await authApi.verifyOtp({ email: cleanEmail, otp, otpType: 'LOGIN_MFA' });
      if (!result?.accessToken) {
        throw new Error('Xác thực OTP MFA không trả về mã truy cập.');
      }
      await hydrateUserFromTokens(result.accessToken, result.refreshToken || '', cleanEmail, {
        userId: result.userId || result.user?.userId || result.user?.id,
        fullName: result.user?.fullName,
        roles: result.roles || result.user?.roles,
      });
    },
    [hydrateUserFromTokens],
  );

  const register = useCallback(async (payload: RegisterPayload) => {
    await authApi.register(payload);
  }, []);

  const verifyRegisterOtp = useCallback(async (email: string, otp: string) => {
    await authApi.verifyOtp({ email, otp, otpType: 'REGISTER' });
  }, []);

  const resendOtp = useCallback(async (email: string, otpType: OtpType) => {
    await authApi.resendOtp(email, otpType);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await authApi.forgotPassword(email);
  }, []);

  const verifyPasswordResetOtp = useCallback(async (email: string, otp: string) => {
    const res = await authApi.verifyOtp({ email, otp, otpType: 'PASSWORD_RESET' });
    if (!res?.resetToken) {
      throw new Error('Không nhận được mã đặt lại mật khẩu (resetToken).');
    }
    return res.resetToken;
  }, []);

  const resetPassword = useCallback(async (payload: ResetPasswordPayload) => {
    await authApi.resetPassword(payload);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = await tokenStorage.getAccessToken();
    if (!token) return null;
    const me = await authApi.getMe();
    const merged = mergeUserProfile(user, me);
    await tokenStorage.saveUser(merged);
    setUser(merged);
    return merged;
  }, [user]);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload): Promise<UserProfile> => {
      const updated = await authApi.updateMe(payload);
      const merged = mergeUserProfile(user, updated);
      await tokenStorage.saveUser(merged);
      setUser(merged);
      return merged;
    },
    [user],
  );

  const uploadAvatar = useCallback(
    async (file: MobileImageFile): Promise<UserProfile> => {
      const updated = await authApi.uploadAvatar(file);
      const merged = mergeUserProfile(user, updated);
      await tokenStorage.saveUser(merged);
      setUser(merged);
      return merged;
    },
    [user],
  );

  const changePassword = useCallback(async (payload: ChangePasswordPayload) => {
    await authApi.changePassword(payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout(false);
    } catch {
      // Vẫn xóa phiên cục bộ nếu server báo lỗi
    } finally {
      await tokenStorage.clearSession();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isHydrating,
        login,
        verifyLoginMfa,
        register,
        verifyRegisterOtp,
        resendOtp,
        requestPasswordReset,
        verifyPasswordResetOtp,
        resetPassword,
        refreshProfile,
        updateProfile,
        uploadAvatar,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
