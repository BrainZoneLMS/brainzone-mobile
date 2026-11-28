import { CourseTopic } from './course';

export type EnrollmentStatus = 'ACTIVE' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface EnrollmentItem {
  id: string;
  enrollmentId?: string;
  courseId: string;
  courseTitle: string;
  instructorName?: string;
  topic: CourseTopic;
  thumbnailUrl?: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  durationHours?: number;
  totalDurationSeconds?: number;
  status: EnrollmentStatus;
  enrolledAt?: string;
  lastAccessedAt?: string;
  lastAccessedLessonId?: string;
  completedAt?: string;
  certificateUuid?: string;
}

export interface EnrollmentStatusResult {
  courseId: string;
  isEnrolled: boolean;
  enrollmentId?: string;
  status?: string;
  progressPercent?: number;
}

export interface LessonProgressEntry {
  lessonId: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  isUnlocked?: boolean;
  lastPositionSeconds?: number;
  watchedSeconds?: number;
  durationSeconds?: number;
}

export interface CourseProgressDetail {
  enrollmentId?: string;
  courseId: string;
  status?: string;
  progressPercent: number;
  isSequential: boolean;
  lastAccessedLessonId?: string;
  unlockedLessonIds: string[];
  completedLessonIds: string[];
  lessons?: LessonProgressEntry[];
}

export interface PlaybackSessionResponse {
  sessionId: string;
  lessonId?: string;
  streamUrl: string;
  videoSourceType?: string;
  lastPositionSeconds: number;
  durationSeconds?: number;
  isFreePreview?: boolean;
}

export interface OfflineProgressItem {
  lessonId: string;
  courseId: string;
  lessonType?: 'VIDEO' | 'READING';
  lastPositionSeconds: number;
  durationSeconds: number;
  isCompleted: boolean;
  clientTimestamp: string;
}

export interface CertificateItem {
  id: string;
  courseId: string;
  courseTitle: string;
  studentName?: string;
  isEarned: boolean;
  completedDateLabel?: string;
  issuedAt?: string;
  certificateUuid?: string;
  remainingPercent?: number;
  pdfStatus?: 'PENDING' | 'READY';
  pdfUrl?: string;
  verificationHash?: string;
}
