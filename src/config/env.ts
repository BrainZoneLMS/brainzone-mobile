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
const minioMediaBucket = process.env.EXPO_PUBLIC_MINIO_MEDIA_BUCKET || 'lms-media';

export const ENV = {
  /** Toàn bộ request từ Mobile (trừ PUT MinIO Pre-signed URL) đều đi qua 1 cổng API Gateway duy nhất */
  API_GATEWAY_URL: gatewayUrl.replace(/\/+$/, ''),
  API_BASE_URL: gatewayUrl.replace(/\/+$/, ''),
  MINIO_PUBLIC_URL: minioUrl,
  MINIO_BUCKET: minioBucket,
  MINIO_MEDIA_BUCKET: minioMediaBucket,
  USE_MOCK: process.env.EXPO_PUBLIC_USE_MOCK === 'true',
  REQUEST_TIMEOUT_MS: 20000,
} as const;

/**
 * Chuẩn hóa URL media từ backend (ví dụ http://minio:9000/..., http://localhost:9000/..., avatars/..., videos/..., /api/...)
 * sang host có thể truy cập từ Mobile Emulator / Device.
 */
export function resolveMediaUrl(
  rawUrl?: string | null,
  fallbackKind: 'avatar' | 'media' = 'avatar',
): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  if (/^(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  const internalMinioOrigins = ['http://minio:9000', 'https://minio:9000', 'http://host.docker.internal:9000'];
  for (const origin of internalMinioOrigins) {
    if (trimmed.startsWith(origin)) {
      return trimmed.replace(origin, ENV.MINIO_PUBLIC_URL);
    }
  }

  const internalGatewayOrigins = ['http://host.docker.internal:8080', 'https://host.docker.internal:8080'];
  for (const origin of internalGatewayOrigins) {
    if (trimmed.startsWith(origin)) {
      return trimmed.replace(origin, ENV.API_GATEWAY_URL);
    }
  }

  if (Platform.OS === 'android' || !ENV.MINIO_PUBLIC_URL.includes('localhost')) {
    if (trimmed.startsWith('http://localhost:9000')) {
      return trimmed.replace('http://localhost:9000', ENV.MINIO_PUBLIC_URL);
    }
    if (trimmed.startsWith('http://127.0.0.1:9000')) {
      return trimmed.replace('http://127.0.0.1:9000', ENV.MINIO_PUBLIC_URL);
    }
  }

  if (Platform.OS === 'android' || !ENV.API_GATEWAY_URL.includes('localhost')) {
    if (trimmed.startsWith('http://localhost:8080')) {
      return trimmed.replace('http://localhost:8080', ENV.API_GATEWAY_URL);
    }
    if (trimmed.startsWith('http://127.0.0.1:8080')) {
      return trimmed.replace('http://127.0.0.1:8080', ENV.API_GATEWAY_URL);
    }
  }

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('content://') ||
    trimmed.startsWith('ph://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }

  if (trimmed.startsWith('/')) {
    return `${ENV.API_GATEWAY_URL}${trimmed}`;
  }

  const targetBucket =
    fallbackKind === 'media' ||
    trimmed.startsWith('courses/') ||
    trimmed.startsWith('videos/') ||
    trimmed.startsWith('attachments/')
      ? ENV.MINIO_MEDIA_BUCKET
      : ENV.MINIO_BUCKET;
  const normalizedKey = trimmed.replace(/^\/+/, '');
  const bucketPrefix = `${targetBucket}/`;
  const keyWithoutBucket = normalizedKey.startsWith(bucketPrefix)
    ? normalizedKey.slice(bucketPrefix.length)
    : normalizedKey;

  if (
    fallbackKind === 'media' ||
    keyWithoutBucket.startsWith('avatars/') ||
    keyWithoutBucket.startsWith('courses/') ||
    keyWithoutBucket.startsWith('videos/') ||
    keyWithoutBucket.startsWith('attachments/') ||
    keyWithoutBucket.includes('/')
  ) {
    return `${ENV.MINIO_PUBLIC_URL}/${targetBucket}/${keyWithoutBucket}`;
  }

  return `${ENV.API_GATEWAY_URL}/api/v1/users/avatar/${trimmed}`;
}
