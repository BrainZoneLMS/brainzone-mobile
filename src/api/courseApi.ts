import { resolveMediaUrl } from '../config/env';
import { CategoryItem, ChapterQuizSummary, CourseItem, LessonAttachment } from '../types/course';
import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import {
  mapAttachment,
  mapCategory,
  mapCourse,
  normalizePage,
  PagedResult,
  unwrapApiData,
} from './mappers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

export interface CourseQueryParams {
  search?: string;
  categoryId?: string;
  level?: 'basic' | 'advanced' | 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  isFree?: boolean;
  sort?: string;
  page?: number;
  size?: number;
}

export interface PreviewLessonResult {
  streamUrl?: string;
  readingContent?: string;
  durationSeconds?: number;
  videoSourceType?: string;
}

export interface LessonDetailResult {
  streamUrl?: string;
  videoSourceType?: string;
  durationSeconds?: number;
  readingContent?: string;
  description?: string;
  attachments: LessonAttachment[];
}

export const courseApi = {
  async getCategories(): Promise<CategoryItem[]> {
    const res = await apiClient.get(API_ENDPOINTS.COURSE.CATEGORIES);
    const unwrapped = unwrapApiData<AnyRecord[] | { content?: AnyRecord[] }>(res);
    const list = Array.isArray(unwrapped)
      ? unwrapped
      : Array.isArray(unwrapped?.content)
        ? unwrapped.content
        : [];
    return list.map((item, idx) => mapCategory(item, idx));
  },

  async getCourses(params?: CourseQueryParams): Promise<PagedResult<CourseItem>> {
    const query: AnyRecord = {
      page: params?.page ?? 0,
      size: params?.size ?? 10,
    };
    if (params?.search?.trim()) query.search = params.search.trim();
    if (params?.categoryId && params.categoryId !== 'all') query.categoryId = params.categoryId;
    if (params?.level) {
      query.level =
        params.level === 'basic'
          ? 'BEGINNER'
          : params.level === 'advanced'
            ? 'ADVANCED'
            : params.level;
    }
    if (params?.isFree !== undefined) query.isFree = params.isFree;
    if (params?.sort) query.sort = params.sort;

    const res = await apiClient.get(API_ENDPOINTS.COURSE.COURSES, { params: query });
    const page = normalizePage<AnyRecord>(res, query.size);
    return {
      ...page,
      items: page.items.map(mapCourse),
    };
  },

  async getCourseById(courseId: string): Promise<CourseItem> {
    const res = await apiClient.get(API_ENDPOINTS.COURSE.COURSE_DETAIL(courseId));
    const raw = unwrapApiData<AnyRecord>(res);
    return mapCourse(raw);
  },

  async getPreviewLesson(courseId: string, lessonId: string): Promise<PreviewLessonResult> {
    const res = await apiClient.get(API_ENDPOINTS.COURSE.PREVIEW_LESSON(courseId, lessonId));
    const data = unwrapApiData<AnyRecord>(res);
    return {
      streamUrl: resolveMediaUrl(
        data?.playbackUrl ||
          data?.streamUrl ||
          data?.streamingUrl ||
          data?.videoUrl ||
          data?.youtubeUrl ||
          data?.hlsUrl ||
          data?.presignedUrl ||
          data?.signedUrl ||
          data?.url ||
          data?.videoObjectKey,
        'media',
      ),
      readingContent: data?.readingContent || data?.contentMarkdown || data?.content,
      durationSeconds: data?.durationSeconds != null ? Number(data.durationSeconds) : undefined,
      videoSourceType: data?.videoSourceType ? String(data.videoSourceType) : undefined,
    };
  },

  async getChapterQuizzes(chapterId: string): Promise<ChapterQuizSummary[]> {
    const res = await apiClient.get(API_ENDPOINTS.COURSE.CHAPTER_QUIZZES(chapterId));
    const data = unwrapApiData<AnyRecord[] | { quizzes?: AnyRecord[] }>(res);
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.quizzes)
        ? data.quizzes
        : [];
    return list
      .filter((q) => Boolean(q?.id || q?.quizId))
      .map((q) => ({
        id: String(q.id || q.quizId),
        title: String(q.title || 'Bài kiểm tra'),
        durationMinutes: q.durationMinutes != null ? Number(q.durationMinutes) : undefined,
        totalQuestions: q.totalQuestions != null ? Number(q.totalQuestions) : undefined,
        passingScorePercent: q.passingScorePercent != null ? Number(q.passingScorePercent) : undefined,
      }));
  },

  async getLessonDetailOrVideo(courseId: string, lessonId: string): Promise<LessonDetailResult> {
    let videoData: AnyRecord | null = null;
    try {
      const vRes = await apiClient.get(API_ENDPOINTS.COURSE.LESSON_VIDEO(courseId, lessonId));
      videoData = unwrapApiData<AnyRecord>(vRes);
    } catch {
      // Fallback sang GET /api/v1/lessons/{lessonId}
    }

    let detailData: AnyRecord | null = null;
    try {
      const dRes = await apiClient.get(API_ENDPOINTS.COURSE.LESSON_DETAIL(lessonId));
      detailData = unwrapApiData<AnyRecord>(dRes);
    } catch {
      // Bỏ qua nếu chỉ có video endpoint
    }

    const merged = { ...(detailData || {}), ...(videoData || {}) };
    const rawAttachments = Array.isArray(merged.attachments) ? merged.attachments : [];

    return {
      streamUrl: resolveMediaUrl(
        merged.playbackUrl ||
          merged.streamUrl ||
          merged.streamingUrl ||
          merged.videoUrl ||
          merged.youtubeUrl ||
          merged.hlsUrl ||
          merged.presignedUrl ||
          merged.signedUrl ||
          merged.url ||
          merged.mediaUrl ||
          merged.videoObjectKey,
        'media',
      ),
      videoSourceType: merged.videoSourceType ? String(merged.videoSourceType) : undefined,
      durationSeconds:
        merged.durationSeconds != null || merged.videoDurationSeconds != null
          ? Number(merged.durationSeconds ?? merged.videoDurationSeconds)
          : undefined,
      readingContent: merged.readingContent || merged.content,
      description: merged.description || merged.summary,
      attachments: rawAttachments.map((a: AnyRecord, idx: number) => mapAttachment(a, idx)),
    };
  },
};
