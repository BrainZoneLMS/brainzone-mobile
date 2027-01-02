import { resolveMediaUrl } from '../config/env';
import { tokenStorage } from '../storage/tokenStorage';
import {
  CertificateItem,
  CourseProgressDetail,
  EnrollmentItem,
  EnrollmentStatusResult,
  OfflineProgressItem,
  PlaybackSessionResponse,
} from '../types/enrollment';
import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import {
  mapCourseProgress,
  mapEnrollment,
  normalizePage,
  PagedResult,
  unwrapApiData,
  withNotFoundFallback,
} from './mappers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

export const enrollmentApi = {
  async enrollCourse(courseId: string): Promise<EnrollmentItem> {
    const res = await withNotFoundFallback(
      () => apiClient.post(API_ENDPOINTS.ENROLLMENT.ENROLL(courseId)),
      () => apiClient.post(API_ENDPOINTS.ENROLLMENT.ENROLL_FALLBACK, { courseId }),
    );
    return mapEnrollment(unwrapApiData<AnyRecord>(res));
  },

  async getMyEnrollments(params?: {
    status?: 'ACTIVE' | 'COMPLETED' | 'ALL';
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PagedResult<EnrollmentItem>> {
    const query: AnyRecord = {
      page: params?.page ?? 0,
      size: params?.size ?? 50,
    };
    if (params?.status && params.status !== 'ALL') query.status = params.status;
    if (params?.sort) query.sort = params.sort;

    const res = await withNotFoundFallback(
      () => apiClient.get(API_ENDPOINTS.ENROLLMENT.MY_ENROLLMENTS, { params: query }),
      () => apiClient.get(API_ENDPOINTS.ENROLLMENT.MY_ENROLLMENTS_FALLBACK, { params: query }),
    );
    const page = normalizePage<AnyRecord>(res, query.size);
    return {
      ...page,
      items: page.items.map(mapEnrollment),
    };
  },

  async getEnrollmentStatus(courseId: string): Promise<EnrollmentStatusResult> {
    const token = await tokenStorage.getAccessToken();
    if (!token || !courseId) {
      return { courseId, isEnrolled: false };
    }

    try {
      const page = await this.getMyEnrollments({ size: 100 });
      const found = page.items.find((e) => e.courseId === courseId || e.id === courseId);
      if (found) {
        return {
          courseId,
          isEnrolled: true,
          enrollmentId: found.enrollmentId || found.id,
          status: found.status,
          progressPercent: found.progressPercent,
        };
      }
    } catch {
      // Tiếp tục thử endpoint đơn lẻ
    }

    try {
      const res = await apiClient.get(API_ENDPOINTS.ENROLLMENT.STATUS(courseId));
      const data = unwrapApiData<AnyRecord>(res);
      return {
        courseId,
        isEnrolled: Boolean(data?.isEnrolled ?? data?.enrolled),
        enrollmentId: data?.enrollmentId ? String(data.enrollmentId) : undefined,
        status: data?.status ? String(data.status) : undefined,
        progressPercent: data?.progressPercent != null ? Number(data.progressPercent) : undefined,
      };
    } catch {
      return { courseId, isEnrolled: false };
    }
  },

  async getCourseProgress(courseId: string, enrollmentId?: string): Promise<CourseProgressDetail> {
    const res = await withNotFoundFallback(
      () => apiClient.get(API_ENDPOINTS.ENROLLMENT.PROGRESS(courseId)),
      () =>
        apiClient.get(
          API_ENDPOINTS.ENROLLMENT.PROGRESS_BY_ENROLLMENT_FALLBACK(enrollmentId ?? courseId),
        ),
    );
    return mapCourseProgress(unwrapApiData<AnyRecord>(res), courseId);
  },

  async createPlaybackSession(lessonId: string, deviceId: string): Promise<PlaybackSessionResponse> {
    const res = await withNotFoundFallback(
      () => apiClient.post(API_ENDPOINTS.ENROLLMENT.PLAYBACK_SESSION(lessonId), { deviceId }),
      () =>
        apiClient.post(API_ENDPOINTS.ENROLLMENT.PLAYBACK_SESSION_FALLBACK(lessonId), { deviceId }),
    );
    const raw = unwrapApiData<AnyRecord>(res);
    const data = raw?.sessionId ? raw : raw?.data && typeof raw.data === 'object' ? raw.data : raw;
    const rawUrl =
      data?.playbackUrl ||
      data?.streamUrl ||
      data?.streamingUrl ||
      data?.videoUrl ||
      data?.youtubeUrl ||
      data?.hlsUrl ||
      data?.presignedUrl ||
      data?.signedUrl ||
      data?.url ||
      data?.videoObjectKey ||
      '';

    return {
      sessionId: String(data?.sessionId || ''),
      lessonId: data?.lessonId ? String(data.lessonId) : lessonId,
      streamUrl: resolveMediaUrl(rawUrl, 'media') || String(rawUrl),
      videoSourceType: data?.videoSourceType ? String(data.videoSourceType) : undefined,
      lastPositionSeconds: Number(data?.lastStopPosition ?? data?.lastPositionSeconds ?? 0),
      durationSeconds: data?.durationSeconds != null ? Number(data.durationSeconds) : undefined,
      isFreePreview: Boolean(data?.isFreePreview),
    };
  },

  async sendHeartbeat(
    lessonId: string,
    payload: {
      sessionId: string;
      deviceId: string;
      currentPositionSeconds: number;
      durationSeconds: number;
    },
  ): Promise<{ isCompleted?: boolean; courseProgressPercent?: number }> {
    const body = {
      sessionId: payload.sessionId,
      deviceId: payload.deviceId,
      currentPositionSeconds: Math.max(0, Math.floor(payload.currentPositionSeconds)),
      durationSeconds: Math.max(1, Math.floor(payload.durationSeconds)),
    };
    const res = await withNotFoundFallback(
      () => apiClient.post(API_ENDPOINTS.ENROLLMENT.HEARTBEAT(lessonId), body),
      () => apiClient.post(API_ENDPOINTS.ENROLLMENT.HEARTBEAT_FALLBACK(lessonId), body),
    );
    return unwrapApiData(res) || {};
  },

  async completeLesson(
    lessonId: string,
  ): Promise<{
    lessonId?: string;
    nextUnlockedLessonId?: string;
    courseProgressPercent?: number;
    isCourseCompleted?: boolean;
    certificateUuid?: string;
  }> {
    const res = await withNotFoundFallback(
      () => apiClient.post(API_ENDPOINTS.ENROLLMENT.COMPLETE_LESSON(lessonId)),
      () => apiClient.post(API_ENDPOINTS.ENROLLMENT.COMPLETE_LESSON_FALLBACK(lessonId)),
    );
    return unwrapApiData(res) || {};
  },

  async syncOfflineProgress(
    courseId: string,
    deviceId: string,
    items: OfflineProgressItem[],
  ): Promise<{ syncedCount?: number; syncedLessonIds?: string[] }> {
    const syncItems = items.slice(0, 50).map((item) => ({
      lessonId: item.lessonId,
      lessonType: item.lessonType ?? 'VIDEO',
      lastPositionSeconds: Math.max(0, Math.floor(item.lastPositionSeconds)),
      durationSeconds: Math.max(0, Math.floor(item.durationSeconds)),
      isCompleted: Boolean(item.isCompleted),
      clientTimestamp: item.clientTimestamp || new Date().toISOString(),
    }));
    if (syncItems.length === 0) return { syncedCount: 0, syncedLessonIds: [] };

    const body = { courseId, deviceId, syncItems };
    const res = await withNotFoundFallback(
      () => apiClient.post(API_ENDPOINTS.ENROLLMENT.SYNC_PROGRESS, body),
      () => apiClient.post(API_ENDPOINTS.ENROLLMENT.SYNC_PROGRESS_FALLBACK, body),
    );
    const data = unwrapApiData<AnyRecord>(res);
    return {
      syncedCount: data?.syncedCount != null ? Number(data.syncedCount) : syncItems.length,
      syncedLessonIds: Array.isArray(data?.syncedLessonIds)
        ? data.syncedLessonIds.map(String)
        : syncItems.map((i) => i.lessonId),
    };
  },

  async getCertificateByUuid(certificateUuid: string): Promise<CertificateItem> {
    const res = await withNotFoundFallback(
      () => apiClient.get(API_ENDPOINTS.ENROLLMENT.CERTIFICATE_DETAIL(certificateUuid)),
      () => apiClient.get(API_ENDPOINTS.ENROLLMENT.CERTIFICATE_VERIFY_FALLBACK(certificateUuid)),
    );
    const raw = unwrapApiData<AnyRecord>(res);
    return {
      id: String(raw?.certificateUuid || certificateUuid),
      courseId: String(raw?.courseId || ''),
      courseTitle: String(raw?.courseName || raw?.courseTitle || 'Chứng chỉ hoàn thành'),
      studentName: raw?.studentName ? String(raw.studentName) : undefined,
      isEarned: true,
      completedDateLabel: raw?.issuedAt
        ? `Cấp ngày ${new Date(raw.issuedAt).toLocaleDateString('vi-VN')}`
        : undefined,
      issuedAt: raw?.issuedAt ? String(raw.issuedAt) : undefined,
      certificateUuid: String(raw?.certificateUuid || certificateUuid),
      pdfStatus: raw?.pdfStatus,
      pdfUrl: resolveMediaUrl(raw?.pdfUrl),
      verificationHash: raw?.verificationHash ? String(raw.verificationHash) : undefined,
    };
  },

  getCertificateDownloadEndpoint(certificateUuid: string): string {
    return API_ENDPOINTS.ENROLLMENT.CERTIFICATE_DOWNLOAD(certificateUuid);
  },
};
