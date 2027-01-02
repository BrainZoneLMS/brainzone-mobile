import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GATEWAY_URL = (process.env.GATEWAY_URL || 'http://localhost:8080').replace(/\/+$/, '');
const MINIO_PUBLIC_URL = (process.env.MINIO_PUBLIC_URL || 'http://localhost:9000').replace(/\/+$/, '');

/**
 * Bản sao đồng bộ quy tắc resolveMediaUrl trong src/config/env.ts để kiểm chứng
 * trên Node runner (không cần React Native runtime) cho cả Android Emulator & LAN IP.
 */
function resolveMediaUrlPure(rawUrl, { platform = 'android', gatewayUrl, minioPublicUrl, fallbackKind = 'avatar' }) {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  if (/^(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  for (const origin of ['http://minio:9000', 'https://minio:9000', 'http://host.docker.internal:9000']) {
    if (trimmed.startsWith(origin)) return trimmed.replace(origin, minioPublicUrl);
  }
  for (const origin of ['http://host.docker.internal:8080', 'https://host.docker.internal:8080']) {
    if (trimmed.startsWith(origin)) return trimmed.replace(origin, gatewayUrl);
  }
  if (platform === 'android' || !minioPublicUrl.includes('localhost')) {
    if (trimmed.startsWith('http://localhost:9000')) return trimmed.replace('http://localhost:9000', minioPublicUrl);
    if (trimmed.startsWith('http://127.0.0.1:9000')) return trimmed.replace('http://127.0.0.1:9000', minioPublicUrl);
  }
  if (platform === 'android' || !gatewayUrl.includes('localhost')) {
    if (trimmed.startsWith('http://localhost:8080')) return trimmed.replace('http://localhost:8080', gatewayUrl);
    if (trimmed.startsWith('http://127.0.0.1:8080')) return trimmed.replace('http://127.0.0.1:8080', gatewayUrl);
  }
  if (/^(?:https?|file|content|ph|data):/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${gatewayUrl}${trimmed}`;

  const targetBucket =
    fallbackKind === 'media' ||
    trimmed.startsWith('courses/') ||
    trimmed.startsWith('videos/') ||
    trimmed.startsWith('attachments/')
      ? 'lms-media'
      : 'lms-docs';
  const normalizedKey = trimmed.replace(/^\/+/, '');
  const keyWithoutBucket = normalizedKey.startsWith(`${targetBucket}/`)
    ? normalizedKey.slice(targetBucket.length + 1)
    : normalizedKey;
  return `${minioPublicUrl}/${targetBucket}/${keyWithoutBucket}`;
}

test('TC-09.1a: env.ts mặc định USE_MOCK=false và resolveMediaUrl chuẩn hóa đúng cho Android Emulator & LAN IP', () => {
  const envSource = fs.readFileSync(path.resolve(__dirname, '../src/config/env.ts'), 'utf8');
  assert.match(envSource, /USE_MOCK:\s*process\.env\.EXPO_PUBLIC_USE_MOCK\s*===\s*'true'/);
  assert.match(envSource, /android:\s*'http:\/\/10\.0\.2\.2:8080'/);
  assert.match(envSource, /android:\s*'http:\/\/10\.0\.2\.2:9000'/);

  const androidCfg = {
    platform: 'android',
    gatewayUrl: 'http://10.0.2.2:8080',
    minioPublicUrl: 'http://10.0.2.2:9000',
  };
  assert.equal(
    resolveMediaUrlPure('http://minio:9000/lms-docs/thumb.png', androidCfg),
    'http://10.0.2.2:9000/lms-docs/thumb.png'
  );
  assert.equal(
    resolveMediaUrlPure('http://localhost:9000/lms-media/videos/demo.mp4', androidCfg),
    'http://10.0.2.2:9000/lms-media/videos/demo.mp4'
  );
  assert.equal(
    resolveMediaUrlPure('courses/c1/thumb.png', { ...androidCfg, fallbackKind: 'media' }),
    'http://10.0.2.2:9000/lms-media/courses/c1/thumb.png'
  );
  assert.equal(
    resolveMediaUrlPure('youtu.be/IcYpk-Kf4Fo', androidCfg),
    'https://youtu.be/IcYpk-Kf4Fo'
  );

  const lanCfg = {
    platform: 'ios',
    gatewayUrl: 'http://192.168.1.50:8080',
    minioPublicUrl: 'http://192.168.1.50:9000',
  };
  assert.equal(
    resolveMediaUrlPure('http://localhost:9000/lms-docs/cover.png', lanCfg),
    'http://192.168.1.50:9000/lms-docs/cover.png'
  );
});

test('TC-09.1b: Live Gateway + MinIO Contract — Categories, Courses PUBLISHED, Thumbnails 200 & Free Preview Stream', async () => {
  const catRes = await fetch(`${GATEWAY_URL}/api/v1/categories`);
  assert.equal(catRes.status, 200, 'GET /api/v1/categories phải trả 200');
  const catJson = await catRes.json();
  const categories = Array.isArray(catJson) ? catJson : catJson?.data || catJson?.content || [];
  assert.ok(categories.length > 0, 'Cần ít nhất 1 danh mục công khai trong DB');

  const coursesRes = await fetch(`${GATEWAY_URL}/api/v1/courses?page=0&size=20`);
  assert.equal(coursesRes.status, 200, 'GET /api/v1/courses phải trả 200');
  const coursesJson = await coursesRes.json();
  const pageData = coursesJson?.data || coursesJson;
  const courses = pageData?.content || [];
  assert.ok(courses.length >= 5, `Cần >= 5 khóa học PUBLISHED, thực tế: ${courses.length}`);

  // Kiểm tra tất cả khóa đều là PUBLISHED và kiểm chứng thumbnail MinIO trả HTTP 200
  let checkedThumbnails = 0;
  let verifiedPreviewStream = false;

  for (const c of courses) {
    if (c.status) {
      assert.equal(c.status, 'PUBLISHED', `Khóa công khai ${c.title} phải là PUBLISHED`);
    }
    if (c.thumbnailUrl && /minio:9000|localhost:9000|127\.0\.0\.1:9000/i.test(c.thumbnailUrl)) {
      const hostUrl = resolveMediaUrlPure(c.thumbnailUrl, {
        platform: 'ios',
        gatewayUrl: GATEWAY_URL,
        minioPublicUrl: MINIO_PUBLIC_URL,
      });
      const thumbRes = await fetch(hostUrl, { method: 'HEAD' });
      assert.equal(thumbRes.status, 200, `Thumbnail MinIO phải trả HTTP 200: ${hostUrl}`);
      const contentType = thumbRes.headers.get('content-type') || '';
      assert.match(contentType, /^image\//i, `Thumbnail phải có Content-Type image/*, thực tế: ${contentType}`);
      checkedThumbnails++;
    }

    if (!verifiedPreviewStream) {
      const detailRes = await fetch(`${GATEWAY_URL}/api/v1/courses/${c.id}`);
      assert.equal(detailRes.status, 200);
      const detailJson = await detailRes.json();
      const detail = detailJson?.data || detailJson;
      const lessons = (detail?.chapters || []).flatMap((ch) => ch.lessons || []);
      const freeVideo = lessons.find(
        (l) => String(l.lessonType || l.type || '').toUpperCase() === 'VIDEO' && Boolean(l.isFreePreview || l.freePreview)
      );
      if (freeVideo) {
        const previewRes = await fetch(
          `${GATEWAY_URL}/api/v1/courses/${c.id}/preview-lessons/${freeVideo.id || freeVideo.lessonId}`
        );
        assert.equal(previewRes.status, 200, 'Preview lesson API phải trả 200');
        const previewJson = await previewRes.json();
        const previewData = previewJson?.data || previewJson;
        const streamUrl = previewData?.videoUrl || previewData?.streamUrl || previewData?.url;
        assert.ok(streamUrl, 'Preview response phải chứa stream/video URL');

        if (/youtube\.com|youtu\.be/i.test(streamUrl)) {
          verifiedPreviewStream = true;
        } else {
          const playableUrl = resolveMediaUrlPure(streamUrl, {
            platform: 'ios',
            gatewayUrl: GATEWAY_URL,
            minioPublicUrl: MINIO_PUBLIC_URL,
            fallbackKind: 'media',
          });
          const mediaRes = await fetch(playableUrl, { headers: { Range: 'bytes=0-1023' } });
          assert.ok([200, 206].includes(mediaRes.status), `Video MinIO preview phải trả 200/206: ${playableUrl}`);
          verifiedPreviewStream = true;
        }
      }
    }
  }

  assert.ok(verifiedPreviewStream, 'Phải kiểm chứng được ít nhất 1 bài học thử Video (MinIO hoặc YouTube) trên DB thật');
  console.log(`[Mobile Contract] Verified ${courses.length} PUBLISHED courses, ${checkedThumbnails} MinIO thumbnails (200 OK), and Free Preview stream.`);
});

test('TC-09.4: Cross-Platform API Contract — Mobile Endpoints (Filter + Reviews Summary + Announcements)', async () => {
  const freeRes = await fetch(`${GATEWAY_URL}/api/v1/courses?isFree=true&page=0&size=10`);
  assert.equal(freeRes.status, 200);
  const freeJson = await freeRes.json();
  const freeData = freeJson?.data || freeJson;
  const freeCourses = freeData.content || [];
  assert.ok(freeCourses.length > 0, 'Lọc isFree=true trên Mobile phải trả khóa miễn phí');
  for (const c of freeCourses) {
    assert.ok(c.isFree === true || Number(c.price || 0) === 0, `Khóa ${c.title} phải miễn phí`);
  }

  const targetId = freeCourses[0].id;
  const [summaryRes, reviewsRes, ancRes] = await Promise.all([
    fetch(`${GATEWAY_URL}/api/v1/courses/${targetId}/reviews/summary`),
    fetch(`${GATEWAY_URL}/api/v1/courses/${targetId}/reviews?page=0&size=10`),
    fetch(`${GATEWAY_URL}/api/v1/courses/${targetId}/announcements?page=0&size=10`),
  ]);

  assert.equal(summaryRes.status, 200, 'Mobile GET /reviews/summary phải trả 200');
  assert.equal(reviewsRes.status, 200, 'Mobile GET /reviews phải trả 200');
  assert.equal(ancRes.status, 200, 'Mobile GET /announcements phải trả 200');
});

test('TC-09.5: Mobile Contract — Public Stats thật, Reading Content thật & Zero Mock Course', async () => {
  // 1. Kiểm tra /api/v1/courses/public-stats trả số liệu thật
  const statsRes = await fetch(`${GATEWAY_URL}/api/v1/courses/public-stats`);
  assert.equal(statsRes.status, 200, 'GET /api/v1/courses/public-stats phải trả 200');
  const statsJson = await statsRes.json();
  const stats = statsJson?.data || statsJson;
  assert.ok(Number(stats.publishedCourses || 0) >= 5, `publishedCourses phải >= 5, thực tế: ${stats.publishedCourses}`);
  assert.ok(Number(stats.totalLessons || 0) >= 10, `totalLessons phải >= 10, thực tế: ${stats.totalLessons}`);

  // 2. Xác nhận 0 khóa mang tên "Mock Course" & kiểm chứng bài READING trả readingContent thật
  const coursesRes = await fetch(`${GATEWAY_URL}/api/v1/courses?page=0&size=20`);
  const coursesJson = await coursesRes.json();
  const pageData = coursesJson?.data || coursesJson;
  const courses = pageData?.content || [];
  assert.ok(courses.length >= 5, `Cần >= 5 khóa PUBLISHED, thực tế: ${courses.length}`);
  let verifiedReading = false;

  for (const c of courses) {
    assert.ok(!/Mock Course/i.test(c.title || ''), `Phát hiện Mock Course trong danh sách public: ${c.title}`);
    if (!verifiedReading) {
      const detailRes = await fetch(`${GATEWAY_URL}/api/v1/courses/${c.id}`);
      const detailJson = await detailRes.json();
      const detail = detailJson?.data || detailJson || {};
      const readingLesson = (detail.chapters || [])
        .flatMap((ch) => ch.lessons || [])
        .find((l) => String(l.lessonType || l.type || '').toUpperCase() === 'READING' && Boolean(l.isFreePreview || l.freePreview));
      if (readingLesson) {
        const contentRes = await fetch(
          `${GATEWAY_URL}/api/v1/courses/${c.id}/lessons/${readingLesson.id || readingLesson.lessonId}/content`
        );
        assert.equal(contentRes.status, 200, 'GET /lessons/{id}/content cho bài READING preview phải trả 200');
        const contentJson = await contentRes.json();
        const contentData = contentJson?.data || contentJson || {};
        assert.ok(
          String(contentData.readingContent || '').trim().length > 20,
          'readingContent của bài READING thật phải có nội dung (> 20 ký tự)'
        );
        verifiedReading = true;
      }
    }
  }
  assert.ok(verifiedReading, 'Phải kiểm chứng được ít nhất 1 bài READING có readingContent thật');
});
