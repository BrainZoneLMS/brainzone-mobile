import { AxiosError } from 'axios';
import { resolveMediaUrl } from '../config/env';
import { UserProfile } from '../types/auth';
import { CourseReview, QaAnswer, QaThread, ReviewBreakdownRow, ReviewSummary } from '../types/community';
import { CategoryItem, ChapterSummary, CourseItem, CourseLevel, CourseTopic, LessonAttachment, LessonSummary } from '../types/course';
import { CertificateItem, CourseProgressDetail, EnrollmentItem, EnrollmentStatus } from '../types/enrollment';
import { AppNotification, NotificationCategory } from '../types/notification';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

export interface PagedResult<T> {
  items: T[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
  isLast: boolean;
}

export function unwrapApiData<T = AnyRecord>(res: unknown): T {
  if (res && typeof res === 'object' && 'data' in (res as AnyRecord)) {
    const inner = (res as AnyRecord).data;
    if (inner !== undefined) {
      return inner as T;
    }
  }
  return res as T;
}

export function normalizePage<T = AnyRecord>(res: unknown, defaultSize = 10): PagedResult<T> {
  const payload = unwrapApiData<AnyRecord>(res);
  if (Array.isArray(payload)) {
    return {
      items: payload as T[],
      totalElements: payload.length,
      totalPages: 1,
      page: 0,
      size: payload.length || defaultSize,
      isLast: true,
    };
  }
  const nested = payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
    ? (payload.data as AnyRecord)
    : payload;
  const content: T[] = Array.isArray(nested?.content)
    ? nested.content
    : Array.isArray(nested?.items)
      ? nested.items
      : Array.isArray(payload?.data)
        ? payload.data
        : [];
  const totalElements =
    typeof nested?.totalElements === 'number'
      ? nested.totalElements
      : typeof nested?.total === 'number'
        ? nested.total
        : content.length;
  const size = typeof nested?.size === 'number' ? nested.size : defaultSize;
  const totalPages =
    typeof nested?.totalPages === 'number'
      ? nested.totalPages
      : Math.max(1, Math.ceil(totalElements / Math.max(1, size)));
  const page = typeof nested?.page === 'number' ? nested.page : typeof nested?.number === 'number' ? nested.number : 0;
  const isLast =
    typeof nested?.last === 'boolean'
      ? nested.last
      : page + 1 >= totalPages || content.length === 0;

  return {
    items: content,
    totalElements,
    totalPages,
    page,
    size,
    isLast,
  };
}

export async function withNotFoundFallback<T>(
  primary: () => Promise<T>,
  fallback: () => Promise<T>,
): Promise<T> {
  try {
    return await primary();
  } catch (err) {
    const status = (err as AxiosError)?.response?.status;
    if (status === 404 || status === 405) {
      return fallback();
    }
    throw err;
  }
}

export function extractErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi, vui lòng thử lại.'): string {
  if (!err) return fallback;
  const axiosErr = err as AxiosError<AnyRecord>;
  const data = axiosErr.response?.data;
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string' && data.detail.trim()) return data.detail.trim();
    if (typeof data.message === 'string' && data.message.trim()) return data.message.trim();
    if (typeof data.title === 'string' && data.title.trim()) return data.title.trim();
    if (typeof data.error === 'string' && data.error.trim()) return data.error.trim();
  }
  if (axiosErr.message && !axiosErr.message.startsWith('Request failed with status code')) {
    return axiosErr.message;
  }
  return fallback;
}

export function getInitials(name?: string | null, fallback = 'HV'): string {
  if (!name || !name.trim()) return fallback;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase() || fallback;
}

export function formatDurationSeconds(seconds?: number | null): string {
  const total = Math.max(0, Math.floor(Number(seconds || 0)));
  if (!total) return '00:00';
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTotalHoursLabel(totalSeconds?: number | null, durationHours?: number | null): string {
  if (durationHours && Number(durationHours) > 0) {
    const rounded = Math.round(Number(durationHours) * 10) / 10;
    return `${rounded} giờ nội dung`;
  }
  const secs = Number(totalSeconds || 0);
  if (secs <= 0) return 'Tự học linh hoạt';
  const hrs = Math.floor(secs / 3600);
  const mins = Math.round((secs % 3600) / 60);
  if (hrs > 0 && mins > 0) return `${hrs} giờ ${mins} phút nội dung`;
  if (hrs > 0) return `${hrs} giờ nội dung`;
  return `${Math.max(1, mins)} phút nội dung`;
}

export function formatRelativeTime(isoString?: string | null): string {
  if (!isoString) return 'Vừa xong';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Vừa xong';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}

export function formatVndPrice(price?: number | null, isFree?: boolean): string {
  if (isFree || !price || Number(price) <= 0) return 'Miễn phí';
  return `${Math.round(Number(price)).toLocaleString('vi-VN')}đ`;
}

export function inferTopic(text?: string | null): CourseTopic {
  const s = (text || '').toLowerCase();
  if (s.includes('data') || s.includes('sql') || s.includes('ai') || s.includes('ml') || s.includes('phân tích')) {
    return 'data';
  }
  if (s.includes('design') || s.includes('thiết kế') || s.includes('ui') || s.includes('ux') || s.includes('figma')) {
    return 'design';
  }
  if (s.includes('marketing') || s.includes('seo') || s.includes('truyền thông') || s.includes('ads')) {
    return 'marketing';
  }
  if (s.includes('kinh doanh') || s.includes('biz') || s.includes('quản trị') || s.includes('tài chính')) {
    return 'biz';
  }
  return 'code';
}

export function mapUserProfile(raw: AnyRecord): UserProfile {
  const id = String(raw?.userId || raw?.id || raw?.user_id || '');
  const rolesRaw = Array.isArray(raw?.roles) ? raw.roles : [];
  const roles = rolesRaw.map((r: unknown) =>
    typeof r === 'string' ? r : String((r as AnyRecord)?.authority || (r as AnyRecord)?.name || ''),
  ).filter(Boolean);

  const avatarKeyOrUrl = raw?.avatarUrl || raw?.avatarObjectKey || raw?.avatar;
  return {
    id,
    userId: id,
    fullName: String(raw?.fullName || raw?.name || raw?.userName || 'Học viên'),
    userName: raw?.userName ? String(raw.userName) : undefined,
    email: String(raw?.email || ''),
    phoneNumber: raw?.phoneNumber || raw?.phone ? String(raw.phoneNumber || raw.phone) : undefined,
    bio: raw?.bio ? String(raw.bio) : undefined,
    avatarObjectKey: raw?.avatarObjectKey ? String(raw.avatarObjectKey) : undefined,
    avatarUrl: resolveMediaUrl(avatarKeyOrUrl),
    tierLabel: roles.includes('ROLE_ADMIN')
      ? 'Quản trị viên'
      : roles.includes('ROLE_INSTRUCTOR')
        ? 'Giảng viên'
        : 'Học viên',
    status: raw?.status ? String(raw.status) : undefined,
    lastLoginAt: raw?.lastLoginAt ? String(raw.lastLoginAt) : undefined,
    totalStudyHours: raw?.totalStudyHours != null ? Number(raw.totalStudyHours) : undefined,
    studySeconds: raw?.studySeconds != null ? Number(raw.studySeconds) : undefined,
    roles: roles.length > 0 ? roles : ['ROLE_STUDENT'],
  };
}

export function mapCategory(raw: AnyRecord, idx = 0): CategoryItem {
  const id = String(raw?.categoryId || raw?.id || raw?.category_id || `cat-${idx + 1}`);
  const name = String(raw?.name || raw?.title || 'Chuyên đề');
  const count = Number(raw?.courseCount ?? raw?.coursesCount ?? 0);
  const topic = inferTopic(`${name} ${raw?.code ?? ''}`);
  const iconName: CategoryItem['iconName'] =
    name.toLowerCase().includes('ngoại ngữ') || name.toLowerCase().includes('english')
      ? 'language'
      : topic;

  return {
    id,
    code: raw?.code ? String(raw.code) : raw?.slug ? String(raw.slug) : id,
    name,
    courseCount: count,
    courseCountLabel: count > 0 ? `${count} khoá` : 'Khám phá',
    iconName,
    iconUrl: resolveMediaUrl(raw?.iconUrl || raw?.icon_url),
  };
}

export function mapAttachment(raw: AnyRecord, idx = 0): LessonAttachment {
  const bytes = Number(raw?.fileSizeBytes ?? raw?.fileSize ?? 0);
  const sizeLabel =
    bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
      : bytes >= 1024
        ? `${Math.round(bytes / 1024)} KB`
        : undefined;
  const typeExt = String(raw?.fileType || raw?.contentType || 'FILE').split('/').pop()?.toUpperCase() || 'FILE';
  return {
    id: String(raw?.id || raw?.attachmentId || `att-${idx}`),
    fileName: String(raw?.fileName || raw?.name || 'Tài liệu bài học'),
    fileType: raw?.fileType ? String(raw.fileType) : undefined,
    fileSizeBytes: bytes || undefined,
    fileSizeLabel: [typeExt, sizeLabel].filter(Boolean).join(' · '),
    downloadUrl: resolveMediaUrl(
      raw?.downloadUrl || raw?.url || raw?.storagePath || raw?.storageKey,
      'media',
    ),
    storagePath: raw?.storagePath || raw?.storageKey,
  };
}

export function mapLesson(raw: AnyRecord): LessonSummary {
  const id = String(raw?.id || raw?.lessonId || '');
  const rawType = String(raw?.lessonType || raw?.type || 'VIDEO').toUpperCase();
  const type: LessonSummary['type'] =
    rawType === 'QUIZ' ? 'quiz' : rawType === 'READING' ? 'reading' : 'video';
  const durationSeconds = Number(raw?.durationSeconds ?? raw?.videoDurationSeconds ?? 0);
  const isFreePreview = Boolean(raw?.isFreePreview ?? raw?.freePreview ?? raw?.isPreview);
  const attachments = Array.isArray(raw?.attachments)
    ? raw.attachments.map((a: AnyRecord, idx: number) => mapAttachment(a, idx))
    : [];

  return {
    id,
    title: String(raw?.title || 'Bài học'),
    durationSeconds: durationSeconds || undefined,
    durationLabel: durationSeconds > 0
      ? formatDurationSeconds(durationSeconds)
      : raw?.readingEstimatedMinutes
        ? `${raw.readingEstimatedMinutes} phút đọc`
        : String(raw?.duration || '15:00'),
    description: raw?.description ? String(raw.description) : raw?.summary ? String(raw.summary) : undefined,
    readingContent: raw?.readingContent || raw?.content ? String(raw.readingContent || raw.content) : undefined,
    videoUrl: resolveMediaUrl(
      raw?.playbackUrl ||
        raw?.streamUrl ||
        raw?.streamingUrl ||
        raw?.videoUrl ||
        raw?.video_url ||
        raw?.youtubeUrl ||
        raw?.hlsUrl ||
        raw?.mediaUrl ||
        raw?.videoObjectKey ||
        raw?.storageKey,
      'media',
    ),
    isFreePreview,
    isLocked: raw?.isLocked !== undefined ? Boolean(raw.isLocked) : !isFreePreview,
    type,
    quizId: raw?.quizId ? String(raw.quizId) : undefined,
    attachments,
  };
}

export function mapChapter(raw: AnyRecord, idx = 0): ChapterSummary {
  const rawLessons = Array.isArray(raw?.lessons) ? raw.lessons : [];
  const rawQuizzes = Array.isArray(raw?.quizzes)
    ? raw.quizzes
    : raw?.quiz
      ? [raw.quiz]
      : [];

  return {
    id: String(raw?.id || raw?.chapterId || `ch-${idx + 1}`),
    title: String(raw?.title || `Chương ${idx + 1}`),
    lessons: rawLessons.map((l: AnyRecord) => mapLesson(l)),
    quizzes: rawQuizzes
      .filter((q: AnyRecord) => Boolean(q?.id || q?.quizId))
      .map((q: AnyRecord) => ({
        id: String(q.id || q.quizId),
        title: String(q.title || 'Bài kiểm tra'),
        durationMinutes: q.durationMinutes != null ? Number(q.durationMinutes) : undefined,
        totalQuestions: q.totalQuestions != null ? Number(q.totalQuestions) : undefined,
        passingScorePercent: q.passingScorePercent != null ? Number(q.passingScorePercent) : undefined,
      })),
  };
}

export function mapCourse(raw: AnyRecord): CourseItem {
  const id = String(raw?.id || raw?.courseId || '');
  const categoryName =
    typeof raw?.category === 'object' && raw?.category !== null
      ? String(raw.category.name || raw.category.code || 'Chuyên đề')
      : String(raw?.categoryName || raw?.category || 'Chuyên đề');

  const categoryId = String(
    raw?.categoryId ||
      raw?.category_id ||
      (typeof raw?.category === 'object' ? raw.category?.id || raw.category?.categoryId : '') ||
      '',
  );

  const instructorName =
    typeof raw?.instructor === 'object' && raw?.instructor !== null
      ? String(raw.instructor.fullName || raw.instructor.name || 'Giảng viên')
      : String(raw?.instructorName || raw?.instructor || 'Giảng viên');

  const rawPrice = Number(raw?.price ?? 0);
  const isFree = Boolean(raw?.isFree) || rawPrice <= 0;
  const rawOriginalPrice = Number(raw?.originalPrice ?? 0);

  const rawLevel = String(raw?.level || raw?.difficulty || 'BEGINNER').toUpperCase();
  const level: CourseLevel =
    rawLevel.includes('ADV') || rawLevel.includes('EXPERT') || rawLevel.includes('SENIOR')
      ? 'advanced'
      : 'basic';

  const rawChapters = Array.isArray(raw?.chapters)
    ? raw.chapters
    : Array.isArray(raw?.modules)
      ? raw.modules
      : Array.isArray(raw?.curriculum)
        ? raw.curriculum
        : [];
  const chapters = rawChapters.map((ch: AnyRecord, idx: number) => mapChapter(ch, idx));

  const lessonCountFromChapters = chapters.reduce((sum: number, ch: ChapterSummary) => sum + ch.lessons.length, 0);
  const totalLessonsCount = Number(raw?.totalLessons ?? raw?.lessonsCount ?? lessonCountFromChapters);

  const defaultQuizId =
    chapters.find((ch: ChapterSummary) => ch.quizzes && ch.quizzes.length > 0)?.quizzes?.[0]?.id ||
    (raw?.defaultQuizId ? String(raw.defaultQuizId) : undefined);

  const enrolledCount = Number(raw?.enrollmentCount ?? raw?.enrolledCount ?? raw?.studentsCount ?? 0);
  const rating = Number(raw?.averageRating ?? raw?.rating ?? raw?.ratingAvg ?? 5.0);
  const reviewCount = Number(raw?.reviewCount ?? raw?.reviewsCount ?? raw?.ratingCount ?? 0);

  const rawGoals = Array.isArray(raw?.learningOutcomes)
    ? raw.learningOutcomes
    : Array.isArray(raw?.goals)
      ? raw.goals
      : Array.isArray(raw?.objectives)
        ? raw.objectives
        : [];
  const goals = rawGoals.map((g: unknown) => String(g)).filter(Boolean);
  if (goals.length === 0 && (raw?.shortDescription || raw?.description)) {
    goals.push(String(raw.shortDescription || raw.description));
  }

  return {
    id,
    slug: String(raw?.slug || id),
    title: String(raw?.title || 'Khóa học'),
    description: raw?.description || raw?.shortDescription || raw?.headline ? String(raw.description || raw.shortDescription || raw.headline) : undefined,
    categoryId: categoryId || undefined,
    categoryLabel: categoryName,
    topic: inferTopic(`${categoryName} ${raw?.title ?? ''}`),
    thumbnailUrl: resolveMediaUrl(raw?.thumbnailUrl || raw?.coverUrl || raw?.thumbnail_url || raw?.cover_url),
    instructorName,
    instructorTitle: raw?.instructorTitle ? String(raw.instructorTitle) : typeof raw?.instructor === 'object' ? raw.instructor?.title : undefined,
    instructorBio: raw?.instructorBio ? String(raw.instructorBio) : undefined,
    instructorAvatar: resolveMediaUrl(raw?.instructor?.avatarUrl || raw?.instructorAvatar),
    instructorInitials: getInitials(instructorName, 'GV'),
    rating: Number.isFinite(rating) ? rating : 5.0,
    reviewCount: Number.isFinite(reviewCount) ? reviewCount : 0,
    enrolledCount,
    studentCountLabel: `${enrolledCount.toLocaleString('vi-VN')} học viên`,
    priceType: isFree ? 'free' : 'paid',
    price: rawPrice,
    originalPrice: rawOriginalPrice > rawPrice ? rawOriginalPrice : undefined,
    level,
    priceLabel: formatVndPrice(rawPrice, isFree),
    originalPriceLabel: rawOriginalPrice > rawPrice ? formatVndPrice(rawOriginalPrice, false) : undefined,
    badgeLabel: raw?.badgeLabel ? String(raw.badgeLabel) : isFree ? 'Miễn phí' : level === 'advanced' ? 'Chuyên sâu' : 'Cơ bản',
    totalLessonsCount,
    totalDurationLabel: formatTotalHoursLabel(raw?.totalDurationSeconds ?? raw?.totalDuration, raw?.durationHours),
    durationHours: raw?.durationHours != null ? Number(raw.durationHours) : undefined,
    defaultQuizId,
    goals,
    chapters,
  };
}

export function mapEnrollment(raw: AnyRecord): EnrollmentItem {
  const courseId = String(raw?.courseId || raw?.id || '');
  const progressPercent = Math.min(100, Math.max(0, Math.round(Number(raw?.progressPercent ?? raw?.progress ?? raw?.completionRate ?? 0))));
  const rawStatus = String(raw?.status || 'ACTIVE').toUpperCase();
  const isCompleted = rawStatus === 'COMPLETED' || progressPercent >= 100 || Boolean(raw?.certificateUuid);
  const status: EnrollmentStatus = isCompleted
    ? 'COMPLETED'
    : rawStatus === 'CANCELLED'
      ? 'CANCELLED'
      : 'ACTIVE';

  const instructorName =
    typeof raw?.instructor === 'object' && raw?.instructor !== null
      ? String(raw.instructor.fullName || raw.instructor.name || '')
      : raw?.instructorName
        ? String(raw.instructorName)
        : undefined;

  const title = String(raw?.courseTitle || raw?.title || raw?.courseName || 'Khóa học');

  return {
    id: String(raw?.enrollmentId || raw?.id || courseId),
    enrollmentId: raw?.enrollmentId ? String(raw.enrollmentId) : undefined,
    courseId,
    courseTitle: title,
    instructorName,
    topic: inferTopic(`${title} ${raw?.categoryName ?? ''}`),
    thumbnailUrl: resolveMediaUrl(raw?.thumbnailUrl || raw?.coverUrl),
    progressPercent,
    completedLessons: Number(raw?.completedLessons ?? raw?.completedLessonsCount ?? 0),
    totalLessons: Number(raw?.totalLessons ?? raw?.lessonsCount ?? 0),
    durationHours: raw?.durationHours != null ? Number(raw.durationHours) : undefined,
    totalDurationSeconds: raw?.totalDurationSeconds != null ? Number(raw.totalDurationSeconds) : undefined,
    status,
    enrolledAt: raw?.enrolledAt ? String(raw.enrolledAt) : undefined,
    lastAccessedAt: raw?.lastAccessedAt ? String(raw.lastAccessedAt) : undefined,
    lastAccessedLessonId: raw?.lastAccessedLessonId ? String(raw.lastAccessedLessonId) : undefined,
    completedAt: raw?.completedAt ? String(raw.completedAt) : undefined,
    certificateUuid: raw?.certificateUuid ? String(raw.certificateUuid) : undefined,
  };
}

export function mapCourseProgress(raw: AnyRecord, fallbackCourseId: string): CourseProgressDetail {
  const lessonsList: AnyRecord[] = Array.isArray(raw?.lessons) ? raw.lessons : [];
  const isSequential = raw?.isSequential !== undefined ? Boolean(raw.isSequential) : true;
  const unlockedLessonIds: string[] = [];
  const completedLessonIds: string[] = [];

  const lessons = lessonsList.map((l) => {
    const lessonId = String(l?.lessonId || l?.id || '');
    const st = String(l?.status || 'NOT_STARTED').toUpperCase() as 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
    const isUnlocked = Boolean(l?.isUnlocked) || st === 'COMPLETED' || st === 'IN_PROGRESS' || !isSequential;
    if (lessonId) {
      if (isUnlocked) unlockedLessonIds.push(lessonId);
      if (st === 'COMPLETED') completedLessonIds.push(lessonId);
    }
    return {
      lessonId,
      status: st,
      isUnlocked,
      lastPositionSeconds: l?.lastPositionSeconds != null ? Number(l.lastPositionSeconds) : undefined,
      watchedSeconds: l?.watchedSeconds != null ? Number(l.watchedSeconds) : undefined,
      durationSeconds: l?.durationSeconds != null ? Number(l.durationSeconds) : undefined,
    };
  });

  if (Array.isArray(raw?.unlockedLessonIds)) {
    raw.unlockedLessonIds.forEach((id: unknown) => {
      if (id && !unlockedLessonIds.includes(String(id))) unlockedLessonIds.push(String(id));
    });
  }
  if (Array.isArray(raw?.completedLessonIds)) {
    raw.completedLessonIds.forEach((id: unknown) => {
      if (id && !completedLessonIds.includes(String(id))) completedLessonIds.push(String(id));
    });
  }

  return {
    enrollmentId: raw?.enrollmentId ? String(raw.enrollmentId) : undefined,
    courseId: String(raw?.courseId || fallbackCourseId),
    status: raw?.status ? String(raw.status) : undefined,
    progressPercent: Math.round(Number(raw?.progressPercent ?? 0)),
    isSequential,
    lastAccessedLessonId: raw?.lastAccessedLessonId ? String(raw.lastAccessedLessonId) : undefined,
    unlockedLessonIds,
    completedLessonIds,
    lessons,
  };
}

export function mapReview(raw: AnyRecord, currentUserId?: string): CourseReview {
  const studentId = raw?.studentId ? String(raw.studentId) : undefined;
  const isOwn = Boolean(currentUserId && studentId && studentId === currentUserId);
  const authorName = String(raw?.studentName || raw?.authorName || raw?.author || (isOwn ? 'Bạn' : 'Học viên'));
  return {
    id: String(raw?.id || raw?.reviewId || `rev-${Date.now()}`),
    studentId,
    authorName,
    authorInitials: getInitials(authorName, 'HV'),
    rating: Number(raw?.rating ?? 5),
    comment: String(raw?.comment || raw?.content || ''),
    createdAtLabel: raw?.createdAt ? formatRelativeTime(raw.createdAt) : undefined,
    isOwn,
    isEdited: Boolean(raw?.isEdited),
  };
}

export function mapReviewSummary(raw: AnyRecord, courseId: string): ReviewSummary {
  const totalReviews = Number(raw?.totalReviews ?? 0);
  const breakdownObj = raw?.breakdown || {};
  const percentObj = raw?.breakdownPercent || {};

  const breakdown: ReviewBreakdownRow[] = [5, 4, 3, 2, 1].map((stars) => {
    const count = Number(breakdownObj[`star${stars}Count`] ?? 0);
    const pct =
      percentObj[`star${stars}Percent`] !== undefined
        ? Number(percentObj[`star${stars}Percent`])
        : totalReviews > 0
          ? Math.round((count / totalReviews) * 100)
          : 0;
    return { stars, count, percent: pct };
  });

  const avg = Number(raw?.averageRating ?? 0);
  return {
    courseId: String(raw?.courseId || courseId),
    averageRating: Number.isFinite(avg) ? avg : 0,
    totalReviews: Number.isFinite(totalReviews) ? totalReviews : 0,
    breakdown,
  };
}

export function mapQaAnswer(raw: AnyRecord): QaAnswer {
  const isInstructor = Boolean(raw?.isInstructorAnswer) || String(raw?.authorRole || '').toLowerCase().includes('giảng');
  const authorName = String(raw?.authorName || (isInstructor ? 'Giảng viên' : 'Học viên'));
  return {
    id: String(raw?.id || raw?.answerId || `ans-${Date.now()}`),
    parentId: raw?.parentId ? String(raw.parentId) : null,
    authorName,
    authorInitials: getInitials(authorName, isInstructor ? 'GV' : 'HV'),
    roleLabel: String(raw?.authorRole || (isInstructor ? 'Giảng viên' : 'Học viên')),
    isInstructorAnswer: isInstructor,
    content: String(raw?.content || ''),
    timeAgoLabel: formatRelativeTime(raw?.createdAt),
  };
}

export function mapQaThread(raw: AnyRecord, currentUserId?: string): QaThread {
  const studentId = raw?.studentId ? String(raw.studentId) : undefined;
  const authorName = String(raw?.authorName || raw?.studentName || 'Học viên');
  const rawAnswers: AnyRecord[] = Array.isArray(raw?.answers) ? raw.answers : [];
  const flattenedAnswers: QaAnswer[] = [];
  rawAnswers.forEach((ans) => {
    flattenedAnswers.push(mapQaAnswer(ans));
    if (Array.isArray(ans?.replies)) {
      ans.replies.forEach((rep: AnyRecord) => flattenedAnswers.push(mapQaAnswer(rep)));
    }
  });

  const tsSeconds = raw?.videoTimestampSeconds != null ? Number(raw.videoTimestampSeconds) : undefined;

  return {
    id: String(raw?.id || raw?.threadId || `qa-${Date.now()}`),
    authorName,
    authorInitials: getInitials(authorName, 'HV'),
    authorRole: raw?.authorRole ? String(raw.authorRole) : 'Học viên',
    title: raw?.title ? String(raw.title) : undefined,
    question: String(raw?.content || raw?.question || raw?.title || ''),
    videoTimestampSeconds: tsSeconds,
    videoTimestampLabel: tsSeconds !== undefined ? formatDurationSeconds(tsSeconds) : undefined,
    timeAgoLabel: formatRelativeTime(raw?.createdAt),
    isPinned: Boolean(raw?.isPinned),
    isResolved: Boolean(raw?.isResolved),
    isMine: Boolean(currentUserId && studentId && studentId === currentUserId),
    answersCount: raw?.answersCount != null ? Number(raw.answersCount) : flattenedAnswers.length,
    answers: flattenedAnswers,
  };
}

const NOTIFICATION_LABELS: Record<NotificationCategory, string> = {
  COURSE: 'Khóa học',
  ENROLLMENT: 'Ghi danh',
  ASSESSMENT: 'Kiểm tra',
  COMMUNITY: 'Cộng đồng',
  SYSTEM: 'Hệ thống',
};

export function mapNotification(raw: AnyRecord): AppNotification {
  const rawType = String(raw?.type || raw?.category || 'SYSTEM').toUpperCase();
  const category: NotificationCategory =
    rawType === 'COURSE' ||
    rawType === 'ENROLLMENT' ||
    rawType === 'ASSESSMENT' ||
    rawType === 'COMMUNITY' ||
    rawType === 'SYSTEM'
      ? rawType
      : 'SYSTEM';

  return {
    id: String(raw?.id || ''),
    title: raw?.title ? String(raw.title) : undefined,
    message: String(raw?.message || raw?.content || raw?.title || ''),
    timeLabel: formatRelativeTime(raw?.createdAt),
    typeLabel: NOTIFICATION_LABELS[category],
    category,
    isRead: Boolean(raw?.isRead ?? raw?.read),
    createdAt: raw?.createdAt ? String(raw.createdAt) : undefined,
    data: raw?.data && typeof raw.data === 'object' ? raw.data : undefined,
  };
}

export function mapCertificateFromEnrollment(enr: EnrollmentItem, detail?: AnyRecord): CertificateItem {
  const isEarned = enr.status === 'COMPLETED' || enr.progressPercent >= 100 || Boolean(enr.certificateUuid);
  const completedDate = detail?.issuedAt || enr.completedAt;
  return {
    id: enr.certificateUuid || enr.id,
    courseId: enr.courseId,
    courseTitle: detail?.courseName || enr.courseTitle,
    studentName: detail?.studentName ? String(detail.studentName) : undefined,
    isEarned,
    completedDateLabel: completedDate
      ? `Hoàn thành ngày ${new Date(completedDate).toLocaleDateString('vi-VN')}`
      : isEarned
        ? 'Đã hoàn thành'
        : undefined,
    issuedAt: detail?.issuedAt ? String(detail.issuedAt) : enr.completedAt,
    certificateUuid: detail?.certificateUuid || enr.certificateUuid,
    remainingPercent: isEarned ? 0 : Math.max(0, 100 - enr.progressPercent),
    pdfStatus: detail?.pdfStatus,
    pdfUrl: resolveMediaUrl(detail?.pdfUrl),
    verificationHash: detail?.verificationHash ? String(detail.verificationHash) : undefined,
  };
}
