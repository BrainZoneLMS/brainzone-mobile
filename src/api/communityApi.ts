import {
  CourseReview,
  QaAnswer,
  QaThread,
  ReviewSummary,
} from '../types/community';
import { CourseAnnouncement } from '../types/course';
import { apiClient, UUID_REGEX } from './client';
import { API_ENDPOINTS } from './endpoints';
import {
  mapQaAnswer,
  mapQaThread,
  mapReview,
  mapReviewSummary,
  normalizePage,
  PagedResult,
  unwrapApiData,
} from './mappers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

export const communityApi = {
  async getCourseReviews(
    courseId: string,
    params?: { page?: number; size?: number; rating?: number; sort?: string; currentUserId?: string },
  ): Promise<PagedResult<CourseReview>> {
    const query: AnyRecord = {
      page: params?.page ?? 0,
      size: params?.size ?? 15,
    };
    if (params?.sort) query.sort = params.sort;
    if (params?.rating) query.rating = params.rating;

    const res = await apiClient.get(API_ENDPOINTS.COMMUNITY.REVIEWS(courseId), { params: query });
    const page = normalizePage<AnyRecord>(res, query.size);
    return {
      ...page,
      items: page.items.map((r) => mapReview(r, params?.currentUserId)),
    };
  },

  async getReviewSummary(courseId: string): Promise<ReviewSummary> {
    const res = await apiClient.get(API_ENDPOINTS.COMMUNITY.REVIEWS_SUMMARY(courseId));
    return mapReviewSummary(unwrapApiData<AnyRecord>(res), courseId);
  },

  async getMyReview(courseId: string, currentUserId?: string): Promise<CourseReview | null> {
    try {
      const res = await apiClient.get(API_ENDPOINTS.COMMUNITY.MY_REVIEW(courseId));
      const data = unwrapApiData<AnyRecord>(res);
      if (!data) return null;
      return mapReview(data, currentUserId);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404) return null;
      throw err;
    }
  },

  async createMyReview(
    courseId: string,
    payload: { rating: number; comment: string },
    currentUserId?: string,
  ): Promise<CourseReview> {
    const res = await apiClient.post(API_ENDPOINTS.COMMUNITY.REVIEWS(courseId), {
      rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
      comment: payload.comment.trim(),
    });
    return mapReview(unwrapApiData<AnyRecord>(res), currentUserId);
  },

  async updateMyReview(
    courseId: string,
    payload: { rating: number; comment: string },
    currentUserId?: string,
  ): Promise<CourseReview> {
    const res = await apiClient.put(API_ENDPOINTS.COMMUNITY.MY_REVIEW(courseId), {
      rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
      comment: payload.comment.trim(),
    });
    return mapReview(unwrapApiData<AnyRecord>(res), currentUserId);
  },

  async deleteMyReview(courseId: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.COMMUNITY.MY_REVIEW(courseId));
  },

  async getLessonQaThreads(
    lessonId: string,
    options?: { page?: number; size?: number; includeAnswers?: boolean; currentUserId?: string },
  ): Promise<QaThread[]> {
    if (!UUID_REGEX.test(lessonId)) return [];
    const res = await apiClient.get(API_ENDPOINTS.COMMUNITY.QA_THREADS(lessonId), {
      params: {
        page: options?.page ?? 0,
        size: options?.size ?? 20,
      },
    });
    const page = normalizePage<AnyRecord>(res, options?.size ?? 20);
    let rawThreads = page.items;

    if (options?.includeAnswers && rawThreads.length > 0) {
      const enriched = await Promise.allSettled(
        rawThreads.map(async (t) => {
          if (t.answersCount > 0 && !Array.isArray(t.answers)) {
            const detailRes = await apiClient.get(
              API_ENDPOINTS.COMMUNITY.QA_THREAD_DETAIL(String(t.id || t.threadId)),
            );
            return { ...t, ...unwrapApiData<AnyRecord>(detailRes) };
          }
          return t;
        }),
      );
      rawThreads = enriched.map((r, idx) => (r.status === 'fulfilled' ? r.value : rawThreads[idx]));
    }

    return rawThreads.map((t) => mapQaThread(t, options?.currentUserId));
  },

  async getQaThreadDetail(threadId: string, currentUserId?: string): Promise<QaThread> {
    const res = await apiClient.get(API_ENDPOINTS.COMMUNITY.QA_THREAD_DETAIL(threadId));
    return mapQaThread(unwrapApiData<AnyRecord>(res), currentUserId);
  },

  async createQaThread(
    lessonId: string,
    payload: { courseId: string; title: string; content: string; videoTimestampSeconds?: number },
    currentUserId?: string,
  ): Promise<QaThread> {
    const res = await apiClient.post(API_ENDPOINTS.COMMUNITY.QA_THREADS(lessonId), {
      courseId: payload.courseId,
      title: payload.title.trim(),
      content: payload.content.trim(),
      videoTimestampSeconds: Math.max(0, Math.floor(payload.videoTimestampSeconds ?? 0)),
    });
    return mapQaThread(unwrapApiData<AnyRecord>(res), currentUserId);
  },

  async createQaAnswer(
    threadId: string,
    payload: { content: string; parentId?: string | null },
  ): Promise<QaAnswer> {
    const res = await apiClient.post(API_ENDPOINTS.COMMUNITY.QA_ANSWERS(threadId), {
      content: payload.content.trim(),
      parentId: payload.parentId ?? null,
    });
    return mapQaAnswer(unwrapApiData<AnyRecord>(res));
  },

  async resolveQaThread(threadId: string, isResolved = true): Promise<void> {
    await apiClient.patch(API_ENDPOINTS.COMMUNITY.QA_RESOLVE(threadId), { isResolved });
  },

  async deleteQaThread(threadId: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.COMMUNITY.QA_THREAD_DETAIL(threadId));
  },

  async getCourseAnnouncements(courseId: string): Promise<CourseAnnouncement[]> {
    const res = await apiClient.get(API_ENDPOINTS.COMMUNITY.ANNOUNCEMENTS(courseId), {
      params: { page: 0, size: 10 },
    });
    const page = normalizePage<AnyRecord>(res, 10);
    return page.items.map((a) => ({
      id: String(a?.id || ''),
      title: String(a?.title || 'Thông báo'),
      content: String(a?.content || ''),
      createdAt: String(a?.createdAt || ''),
    }));
  },
};
