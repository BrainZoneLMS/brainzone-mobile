import { Platform } from 'react-native';

const DEFAULT_DEV_GATEWAY = Platform.select({
  android: 'http://10.0.2.2:8080',
  ios: 'http://localhost:8080',
  default: 'http://localhost:8080',
});

const DEFAULT_MINIO_URL = Platform.select({
  android: 'http://10.0.2.2:9000',
  ios: 'http://localhost:9000',
  default: 'http://localhost:9000',
});

const gatewayUrl =
  process.env.EXPO_PUBLIC_API_GATEWAY_URL ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  DEFAULT_DEV_GATEWAY;

const minioUrl = (process.env.EXPO_PUBLIC_MINIO_PUBLIC_URL || DEFAULT_MINIO_URL).replace(/\/+$/, '');
const minioBucket = process.env.EXPO_PUBLIC_MINIO_BUCKET || 'lms-docs';

export const ENV = {
  /** Toàn bộ request từ Mobile (trừ PUT MinIO Pre-signed URL) đều đi qua 1 cổng API Gateway duy nhất */
  API_GATEWAY_URL: gatewayUrl.replace(/\/+$/, ''),
  API_BASE_URL: gatewayUrl.replace(/\/+$/, ''),
  MINIO_PUBLIC_URL: minioUrl,
  MINIO_BUCKET: minioBucket,
  USE_MOCK: process.env.EXPO_PUBLIC_USE_MOCK === 'true',
  REQUEST_TIMEOUT_MS: 20000,
} as const;

/**
 * Chuẩn hóa URL media từ backend (ví dụ http://minio:9000/..., http://localhost:9000/..., avatars/..., /api/...)
 * sang host có thể truy cập từ Mobile Emulator / Device.
 */
export function resolveMediaUrl(rawUrl?: string | null): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith('http://minio:9000')) {
    return trimmed.replace('http://minio:9000', ENV.MINIO_PUBLIC_URL);
  }
  if (trimmed.startsWith('https://minio:9000')) {
    return trimmed.replace('https://minio:9000', ENV.MINIO_PUBLIC_URL);
  }
  if (Platform.OS === 'android') {
    if (trimmed.startsWith('http://localhost:9000')) {
      return trimmed.replace('http://localhost:9000', ENV.MINIO_PUBLIC_URL);
    }
    if (trimmed.startsWith('http://127.0.0.1:9000')) {
      return trimmed.replace('http://127.0.0.1:9000', ENV.MINIO_PUBLIC_URL);
    }
    if (trimmed.startsWith('http://localhost:8080')) {
      return trimmed.replace('http://localhost:8080', ENV.API_GATEWAY_URL);
    }
    if (trimmed.startsWith('http://127.0.0.1:8080')) {
      return trimmed.replace('http://127.0.0.1:8080', ENV.API_GATEWAY_URL);
    }
  }
  if (trimmed.startsWith('avatars/') || trimmed.startsWith('videos/') || trimmed.startsWith('attachments/')) {
    return `${ENV.MINIO_PUBLIC_URL}/${ENV.MINIO_BUCKET}/${trimmed}`;
  }
  if (trimmed.startsWith('/')) {
    return `${ENV.API_GATEWAY_URL}${trimmed}`;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('file://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  return `${ENV.API_GATEWAY_URL}/api/v1/users/avatar/${trimmed}`;
}
