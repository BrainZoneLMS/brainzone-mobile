import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { ENV } from '../config/env';
import { tokenStorage } from '../storage/tokenStorage';
import { AuthTokens } from '../types/auth';
import { API_ENDPOINTS } from './endpoints';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface FailedQueueItem {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/verify',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/resend-otp',
  '/auth/refresh-token',
  '/auth/logout',
];

let isRefreshing = false;
let failedQueue: FailedQueueItem[] = [];
let sessionExpiredListener: (() => void) | null = null;

export function setSessionExpiredListener(listener: (() => void) | null): void {
  sessionExpiredListener = listener;
}

function processQueue(error: unknown, newToken: string | null): void {
  failedQueue.forEach((promise) => {
    if (error || !newToken) {
      promise.reject(error);
    } else {
      promise.resolve(newToken);
    }
  });
  failedQueue = [];
}

function isPublicAuthRequest(url?: string): boolean {
  if (!url) return false;
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');

  if (typeof atob === 'function') {
    const bin = atob(padded);
    return decodeURIComponent(
      bin
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(''),
    );
  }

  let output = '';
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < padded.length; i += 1) {
    const ch = padded[i];
    if (ch === '=') break;
    const val = BASE64_CHARS.indexOf(ch);
    if (val === -1) continue;
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output += String.fromCharCode((buffer >> bits) & 0xff);
    }
  }
  return decodeURIComponent(
    output
      .split('')
      .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
      .join(''),
  );
}

export function decodeJwtPayload(token?: string | null): Record<string, unknown> | null {
  if (!token || typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    return JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function normalizeIdentityRole(rawRole: unknown): string {
  const raw =
    typeof rawRole === 'string'
      ? rawRole
      : ((rawRole as Record<string, unknown>)?.authority ||
          (rawRole as Record<string, unknown>)?.code ||
          (rawRole as Record<string, unknown>)?.role ||
          (rawRole as Record<string, unknown>)?.name ||
          '');
  const upper = String(raw).trim().toUpperCase();
  if (!upper) return '';
  if (upper === 'STUDENT' || upper === 'USER') return 'ROLE_STUDENT';
  if (upper === 'INSTRUCTOR') return 'ROLE_INSTRUCTOR';
  if (upper === 'ADMIN') return 'ROLE_ADMIN';
  return upper.startsWith('ROLE_') ? upper : `ROLE_${upper}`;
}

export function extractRolesFromSession(
  accessToken?: string | null,
  user?: { roles?: unknown; role?: unknown } | null,
): string[] {
  const payload = decodeJwtPayload(accessToken);
  const rawRoles =
    user?.roles ??
    user?.role ??
    payload?.roles ??
    payload?.role ??
    payload?.authorities ??
    (payload?.realm_access as { roles?: unknown } | undefined)?.roles;

  let roleItems: unknown[] = [];
  if (Array.isArray(rawRoles)) {
    roleItems = rawRoles;
  } else if (typeof rawRoles === 'string' && rawRoles.trim()) {
    roleItems = rawRoles.split(/[\s,]+/).filter(Boolean);
  } else if (rawRoles) {
    roleItems = [rawRoles];
  }

  return Array.from(new Set(roleItems.map(normalizeIdentityRole).filter(Boolean)));
}

/**
 * Single HTTP client trỏ duy nhất vào API Gateway (ENV.API_GATEWAY_URL).
 * Mobile không gọi trực tiếp từng microservice; API Gateway chịu trách nhiệm định tuyến /api/v1/*.
 */
export const gatewayClient: AxiosInstance = axios.create({
  baseURL: ENV.API_GATEWAY_URL,
  timeout: ENV.REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export const apiClient = gatewayClient;

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const [accessToken, user] = await Promise.all([
    tokenStorage.getAccessToken(),
    tokenStorage.getUser(),
  ]);

  if (accessToken && config.headers && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  const payload = accessToken ? decodeJwtPayload(accessToken) : null;
  const rawUserId =
    user?.userId ||
    user?.id ||
    (payload?.userId as string | undefined) ||
    (payload?.user_id as string | undefined) ||
    (payload?.uid as string | undefined) ||
    (payload?.sub as string | undefined) ||
    (payload?.id as string | undefined) ||
    '';

  const normalizedId = String(rawUserId).trim();
  if (UUID_REGEX.test(normalizedId) && config.headers && !config.headers['X-User-Id']) {
    config.headers['X-User-Id'] = normalizedId;
  }

  const roles = extractRolesFromSession(accessToken, user);
  if (roles.length > 0 && (UUID_REGEX.test(normalizedId) || accessToken) && config.headers && !config.headers['X-User-Roles']) {
    config.headers['X-User-Roles'] = roles.join(',');
  }

  if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;

    if (!originalRequest || status !== 401 || originalRequest._retry || isPublicAuthRequest(originalRequest.url)) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      originalRequest._retry = true;
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((newToken) => {
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return apiClient(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) {
        throw new Error('Missing refresh token');
      }

      const refreshResponse = await axios.post<{ data?: AuthTokens } | AuthTokens>(
        `${ENV.API_GATEWAY_URL}${API_ENDPOINTS.AUTH.REFRESH_TOKEN}`,
        { refreshToken },
        {
          timeout: ENV.REQUEST_TIMEOUT_MS,
          headers: { 'Content-Type': 'application/json' },
        },
      );

      const raw = refreshResponse.data as { data?: AuthTokens } & AuthTokens;
      const tokenData = (raw?.data && typeof raw.data === 'object' ? raw.data : raw) as AuthTokens;
      if (!tokenData?.accessToken) {
        throw new Error('Invalid refresh token response');
      }

      await tokenStorage.saveTokens({
        accessToken: tokenData.accessToken,
        refreshToken: tokenData.refreshToken || refreshToken,
      });
      processQueue(null, tokenData.accessToken);

      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${tokenData.accessToken}`;
      }
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      await tokenStorage.clearSession();
      sessionExpiredListener?.();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
