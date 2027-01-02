import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Tự nạp biến cấu hình từ process.env hoặc fallback từ ../brainzone-web/.env.e2e (nếu có)
 */
function loadFallbackEnv() {
  const envMap = {};
  const candidatePaths = [
    path.resolve(__dirname, '../.env.e2e'),
    path.resolve(__dirname, '../../brainzone-web/.env.e2e'),
  ];
  for (const filePath of candidatePaths) {
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
      const idx = trimmed.indexOf('=');
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (key && val && !envMap[key]) envMap[key] = val;
    }
  }
  return envMap;
}

const fileEnv = loadFallbackEnv();
const cfg = (key, fallback = '') => (process.env[key] || fileEnv[key] || fallback).trim();

const GATEWAY_URL = cfg('GATEWAY_URL', cfg('E2E_API_GATEWAY_URL', 'http://localhost:8080')).replace(/\/+$/, '');
const STUDENT_EMAIL = cfg('E2E_STUDENT_EMAIL', 'student@test.com');
const STUDENT_PASSWORD = cfg('E2E_STUDENT_PASSWORD', '');
const COURSE_ID = cfg('E2E_COURSE_ID', 'e5c5924c-5d05-4177-9aa2-de7ef1ee1e85');
const CERT_UUID = cfg('E2E_CERT_UUID', 'd9b18924-0305-4f19-b2ae-92dac47b5ac3');
const INVALID_CERT_UUID = '00000000-0000-0000-0000-000000000000';

function unwrapData(body) {
  if (!body || typeof body !== 'object') return body;
  return 'data' in body && body.data !== undefined && body.data !== null ? body.data : body;
}

async function loginStudent() {
  assert.ok(STUDENT_PASSWORD, 'Thiếu E2E_STUDENT_PASSWORD (đặt trong env hoặc .env.e2e)');
  const res = await fetch(`${GATEWAY_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      authType: 'EMAIL_PASSWORD',
      email: STUDENT_EMAIL,
      password: STUDENT_PASSWORD,
    }),
  });
  assert.equal(res.status, 200, `POST /api/v1/auth/login phải trả 200, nhận ${res.status}`);
  const data = unwrapData(await res.json());
  assert.ok(data?.accessToken, 'Login response phải chứa accessToken');
  return data.accessToken;
}

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
}

test('TC-MOB-01: Mobile Source Guards — USE_MOCK=false, YouTube WebView Heartbeat 409 & Quiz % Unit', () => {
  const envSrc = fs.readFileSync(path.resolve(__dirname, '../src/config/env.ts'), 'utf8');
  assert.match(envSrc, /USE_MOCK:\s*process\.env\.EXPO_PUBLIC_USE_MOCK\s*===\s*'true'/);

  const learningSrc = fs.readFileSync(path.resolve(__dirname, '../src/screens/learning/LearningScreen.tsx'), 'utf8');
  assert.match(learningSrc, /409/, 'LearningScreen.tsx phải xử lý HTTP 409 Single Active Stream');
  assert.match(learningSrc, /heartbeat/i, 'LearningScreen.tsx phải gửi heartbeat duy trì phiên phát');

  const quizSrc = fs.readFileSync(path.resolve(__dirname, '../src/screens/assessment/QuizScreen.tsx'), 'utf8');
  assert.match(quizSrc, /overview\.bestScore\}%/, 'QuizScreen.tsx phải hiển thị bestScore theo đơn vị % khớp BE');
});

test('TC-MOB-02: Live Mobile Enrollment, Course Progress & Offline Sync Monotonic Contract', async (t) => {
  if (!STUDENT_PASSWORD) {
    t.skip('Bỏ qua vì chưa có E2E_STUDENT_PASSWORD');
    return;
  }
  const token = await loginStudent();
  const headers = authHeaders(token);

  const myEnrollsRes = await fetch(`${GATEWAY_URL}/api/v1/me/enrollments?size=100`, { headers });
  assert.equal(myEnrollsRes.status, 200, 'GET /api/v1/me/enrollments phải trả 200');
  const enrollsData = unwrapData(await myEnrollsRes.json());
  const list = Array.isArray(enrollsData) ? enrollsData : enrollsData?.content || [];
  const target = list.find((e) => (e.courseId || e.id) === COURSE_ID);
  assert.ok(target, `Học viên ${STUDENT_EMAIL} phải có ghi danh khóa ${COURSE_ID}`);

  // Kiểm tra thêm POST /enroll (Idempotent 200) & GET /enrollment-status (200) của enrollmentApi.ts
  const enrollIdempotentRes = await fetch(`${GATEWAY_URL}/api/v1/courses/${COURSE_ID}/enroll`, {
    method: 'POST',
    headers,
  });
  assert.equal(enrollIdempotentRes.status, 200, 'POST /courses/{id}/enroll lặp lại phải Idempotent trả 200');

  const statusRes = await fetch(`${GATEWAY_URL}/api/v1/courses/${COURSE_ID}/enrollment-status`, { headers });
  assert.equal(statusRes.status, 200, 'GET /courses/{id}/enrollment-status phải trả 200');
  const statusData = unwrapData(await statusRes.json());
  assert.equal(Boolean(statusData?.isEnrolled ?? statusData?.enrolled ?? true), true);

  const progressRes = await fetch(`${GATEWAY_URL}/api/v1/courses/${COURSE_ID}/progress`, { headers });
  assert.equal(progressRes.status, 200, 'GET /api/v1/courses/{id}/progress phải trả 200');
  const progress = unwrapData(await progressRes.json());
  const lessons = progress?.lessons || [];
  assert.ok(lessons.length > 0, 'Khóa học phải có danh sách bài học');

  const firstLesson = lessons[0];
  const lessonId = firstLesson.lessonId || firstLesson.id;

  // Offline Sync hợp lệ (200) & mảng rỗng (400)
  const syncOk = await fetch(`${GATEWAY_URL}/api/v1/progress/sync`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      courseId: COURSE_ID,
      deviceId: `mobile-android-e2e-${Date.now()}`,
      syncItems: [
        {
          lessonId,
          lessonType: 'VIDEO',
          lastPositionSeconds: 5,
          durationSeconds: 300,
          isCompleted: false,
          clientTimestamp: new Date().toISOString(),
        },
      ],
    }),
  });
  assert.equal(syncOk.status, 200, 'POST /api/v1/progress/sync hợp lệ phải trả 200');

  const syncBad = await fetch(`${GATEWAY_URL}/api/v1/progress/sync`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ courseId: COURSE_ID, deviceId: 'mobile-e2e', syncItems: [] }),
  });
  assert.equal(syncBad.status, 400, 'POST /api/v1/progress/sync mảng rỗng phải bị chặn 400');
});

test('TC-MOB-03: Cross-Platform Single Active Stream (Web <-> Mobile 409 Conflict 2-Way)', async (t) => {
  if (!STUDENT_PASSWORD) {
    t.skip('Bỏ qua vì chưa có E2E_STUDENT_PASSWORD');
    return;
  }
  const token = await loginStudent();
  const headers = authHeaders(token);

  const progressRes = await fetch(`${GATEWAY_URL}/api/v1/courses/${COURSE_ID}/progress`, { headers });
  const progress = unwrapData(await progressRes.json());
  const lessonId = progress?.lessons?.[0]?.lessonId || progress?.lessons?.[0]?.id;
  assert.ok(lessonId, 'Phải có lessonId để test Single Active Stream');

  const webDevice = `web-e2e-${Date.now()}`;
  const mobileDevice = `mobile-android-e2e-${Date.now()}`;

  // 1. Web chiếm phiên (200)
  const webPsRes = await fetch(`${GATEWAY_URL}/api/v1/lessons/${lessonId}/playback-session`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ deviceId: webDevice }),
  });
  assert.equal(webPsRes.status, 200);
  const webSession = unwrapData(await webPsRes.json());

  // 2. Mobile chiếm phiên (200) -> Web heartbeat phải bị chặn 409, Mobile 200
  const mobPsRes = await fetch(`${GATEWAY_URL}/api/v1/lessons/${lessonId}/playback-session`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ deviceId: mobileDevice }),
  });
  assert.equal(mobPsRes.status, 200);
  const mobSession = unwrapData(await mobPsRes.json());

  const webHbBlocked = await fetch(`${GATEWAY_URL}/api/v1/lessons/${lessonId}/heartbeat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sessionId: webSession.sessionId,
      deviceId: webDevice,
      currentPositionSeconds: 15,
      durationSeconds: 300,
    }),
  });
  assert.equal(webHbBlocked.status, 409, 'Web mất phiên cho Mobile phải bị chặn 409');

  const mobHbOk = await fetch(`${GATEWAY_URL}/api/v1/lessons/${lessonId}/heartbeat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sessionId: mobSession.sessionId,
      deviceId: mobileDevice,
      currentPositionSeconds: 20,
      durationSeconds: 300,
    }),
  });
  assert.equal(mobHbOk.status, 200, 'Mobile đang giữ phiên phải nhận 200');

  // 3. Web giành lại phiên -> Mobile heartbeat lập tức bị chặn 409 (2 chiều)
  const webReclaim = await fetch(`${GATEWAY_URL}/api/v1/lessons/${lessonId}/playback-session`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ deviceId: webDevice }),
  });
  assert.equal(webReclaim.status, 200);

  const mobHbBlocked = await fetch(`${GATEWAY_URL}/api/v1/lessons/${lessonId}/heartbeat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sessionId: mobSession.sessionId,
      deviceId: mobileDevice,
      currentPositionSeconds: 25,
      durationSeconds: 300,
    }),
  });
  assert.equal(mobHbBlocked.status, 409, 'Sau khi Web giành lại phiên, Mobile phải bị chặn 409');
});

test('TC-MOB-04: Live Mobile Quiz Overview, Best Score, Attempt Review & 422 Retake Guard', async (t) => {
  if (!STUDENT_PASSWORD) {
    t.skip('Bỏ qua vì chưa có E2E_STUDENT_PASSWORD');
    return;
  }
  const token = await loginStudent();
  const headers = authHeaders(token);

  const progressRes = await fetch(`${GATEWAY_URL}/api/v1/courses/${COURSE_ID}/progress`, { headers });
  const progress = unwrapData(await progressRes.json());
  const quizzes = progress?.quizzes || [];
  const mainQuiz =
    quizzes.find((q) => (q?.quizId || q?.id) && !String(q?.title || '').startsWith('[E2E Temp]')) || quizzes[0];
  const quizId = mainQuiz?.quizId || mainQuiz?.id;
  assert.ok(quizId, 'Khóa học phải có ít nhất 1 Quiz');

  const [ovRes, histRes] = await Promise.all([
    fetch(`${GATEWAY_URL}/api/v1/quizzes/${quizId}/overview`, { headers }),
    fetch(`${GATEWAY_URL}/api/v1/quizzes/${quizId}/attempts`, { headers }),
  ]);
  assert.equal(ovRes.status, 200);
  assert.equal(histRes.status, 200);

  const overview = unwrapData(await ovRes.json());
  const history = unwrapData(await histRes.json());
  const attempts = history?.attempts || history?.data?.attempts || [];

  if (attempts.length > 0) {
    const maxPct = Math.max(...attempts.map((a) => Number(a.scorePercent ?? 0)));
    assert.ok(Number(overview.bestScore ?? 0) >= maxPct, 'Best Score phải >= điểm cao nhất các lượt thi');

    const attemptId = attempts[0].attemptId || attempts[0].id;
    const detailRes = await fetch(`${GATEWAY_URL}/api/v1/quizzes/attempts/${attemptId}`, { headers });
    assert.equal(detailRes.status, 200);
    const detail = unwrapData(await detailRes.json());
    assert.ok(Array.isArray(detail?.reviewDetails) && detail.reviewDetails.length > 0);
  }

  if (Number(overview?.remainingRetakes ?? 1) === 0 && !overview?.activeAttemptId) {
    const blockedStart = await fetch(`${GATEWAY_URL}/api/v1/quizzes/${quizId}/start`, {
      method: 'POST',
      headers,
    });
    assert.equal(blockedStart.status, 422, 'Hết lượt thi phải bị chặn HTTP 422');
  }
});

test('TC-MOB-05: Live Mobile Certificate Verify (Valid/NotFound) & Authenticated PDF Download', async (t) => {
  if (!STUDENT_PASSWORD) {
    t.skip('Bỏ qua vì chưa có E2E_STUDENT_PASSWORD');
    return;
  }
  const token = await loginStudent();

  const validRes = await fetch(`${GATEWAY_URL}/api/v1/certificates/${CERT_UUID}`);
  assert.equal(validRes.status, 200, 'Tra cứu UUID chứng chỉ thật phải trả 200');
  const validData = unwrapData(await validRes.json());
  assert.equal(validData?.certificateUuid, CERT_UUID);

  const pdfRes = await fetch(`${GATEWAY_URL}/api/v1/certificates/${CERT_UUID}/download`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(pdfRes.status, 200, 'Tải PDF chứng chỉ trên Mobile với JWT Bearer phải trả 200');
  assert.match(pdfRes.headers.get('content-type') || '', /application\/pdf/i);
  const buf = Buffer.from(await pdfRes.arrayBuffer());
  assert.ok(buf.length > 1000, 'File PDF phải có dung lượng > 1000 bytes');
  assert.equal(buf.subarray(0, 5).toString('ascii'), '%PDF-', 'File tải về phải là định dạng PDF hợp lệ');

  const invalidRes = await fetch(`${GATEWAY_URL}/api/v1/certificates/${INVALID_CERT_UUID}`);
  assert.equal(invalidRes.status, 404, 'UUID giả phải trả 404');
});
