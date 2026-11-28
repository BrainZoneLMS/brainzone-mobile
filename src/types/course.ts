export type CourseTopic = 'code' | 'data' | 'design' | 'marketing' | 'biz';

export type CoursePriceFilter = 'all' | 'free' | 'paid';
export type CourseLevel = 'basic' | 'advanced';

export interface CategoryItem {
  id: string;
  code?: string;
  name: string;
  courseCount?: number;
  courseCountLabel: string;
  iconName: 'code' | 'marketing' | 'design' | 'biz' | 'language' | 'data';
  iconUrl?: string;
}

export interface LessonAttachment {
  id: string;
  fileName: string;
  fileType?: string;
  fileSizeBytes?: number;
  fileSizeLabel?: string;
  downloadUrl?: string;
  storagePath?: string;
}

export interface LessonSummary {
  id: string;
  title: string;
  durationLabel: string;
  durationSeconds?: number;
  description?: string;
  readingContent?: string;
  videoUrl?: string;
  isFreePreview?: boolean;
  isLocked?: boolean;
  isCompleted?: boolean;
  type?: 'video' | 'reading' | 'quiz';
  quizId?: string;
  attachments?: LessonAttachment[];
}

export interface ChapterQuizSummary {
  id: string;
  title: string;
  durationMinutes?: number;
  totalQuestions?: number;
  passingScorePercent?: number;
}

export interface ChapterSummary {
  id: string;
  title: string;
  lessons: LessonSummary[];
  quizzes?: ChapterQuizSummary[];
}

export interface CourseItem {
  id: string;
  slug: string;
  title: string;
  description?: string;
  categoryId?: string;
  categoryLabel: string;
  topic: CourseTopic;
  thumbnailUrl?: string;
  instructorName: string;
  instructorTitle?: string;
  instructorBio?: string;
  instructorAvatar?: string;
  instructorInitials: string;
  rating: number;
  reviewCount: number;
  enrolledCount?: number;
  studentCountLabel: string;
  priceType: 'free' | 'paid';
  price: number;
  originalPrice?: number;
  level: CourseLevel;
  priceLabel: string;
  originalPriceLabel?: string;
  badgeLabel?: string;
  totalLessonsCount: number;
  totalDurationLabel: string;
  durationHours?: number;
  defaultQuizId?: string;
  goals: string[];
  chapters: ChapterSummary[];
}

export interface CourseAnnouncement {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}
