import { assessmentApi } from '../api/assessmentApi';
import { courseApi } from '../api/courseApi';
import { UserProfile } from '../types/auth';
import { EnrollmentItem } from '../types/enrollment';
import { QuizAttemptHistoryItem } from '../types/quiz';

export interface StudentComputedStats {
  inProgressCount: number;
  completedCount: number;
  certificateCount: number;
  totalDurationLabel: string;
}

export function computeStudentStats(
  enrollments: EnrollmentItem[],
  user?: UserProfile | null,
): StudentComputedStats {
  let inProgressCount = 0;
  let completedCount = 0;
  let certificateCount = 0;
  let estimatedHours = 0;

  enrollments.forEach((e) => {
    const isCompleted = e.status === 'COMPLETED' || e.progressPercent >= 100;
    if (isCompleted) completedCount += 1;
    else if (e.status !== 'CANCELLED') inProgressCount += 1;

    if (e.certificateUuid || isCompleted) certificateCount += 1;

    const courseHours =
      e.durationHours && e.durationHours > 0
        ? e.durationHours
        : e.totalDurationSeconds && e.totalDurationSeconds > 0
          ? e.totalDurationSeconds / 3600
          : ((e.totalLessons || 8) * 25) / 60;
    estimatedHours += (courseHours * e.progressPercent) / 100;
  });

  const userHours =
    user?.totalStudyHours && user.totalStudyHours > 0
      ? user.totalStudyHours
      : user?.studySeconds && user.studySeconds > 0
        ? user.studySeconds / 3600
        : 0;
  const totalHours = Math.max(userHours, estimatedHours);
  const wholeHours = Math.floor(totalHours);
  const mins = Math.round((totalHours - wholeHours) * 60);
  const totalDurationLabel = totalHours <= 0 ? '0h 0p' : `${wholeHours}h ${mins}p`;

  return {
    inProgressCount,
    completedCount,
    certificateCount,
    totalDurationLabel,
  };
}

/**
 * Tổng hợp lịch sử các lần thi gần đây từ những khóa học học viên đã ghi danh.
 */
export async function fetchRecentQuizAttemptsForEnrollments(
  enrollments: EnrollmentItem[],
  maxCourses = 5,
): Promise<QuizAttemptHistoryItem[]> {
  const targetCourses = enrollments.slice(0, maxCourses);
  const collected: QuizAttemptHistoryItem[] = [];
  const seenQuizIds = new Set<string>();

  await Promise.all(
    targetCourses.map(async (enr) => {
      try {
        const course = await courseApi.getCourseById(enr.courseId);
        await Promise.all(
          course.chapters.map(async (ch) => {
            const quizzes =
              ch.quizzes && ch.quizzes.length > 0
                ? ch.quizzes
                : await courseApi.getChapterQuizzes(ch.id).catch(() => []);
            await Promise.all(
              quizzes.map(async (q) => {
                if (seenQuizIds.has(q.id)) return;
                seenQuizIds.add(q.id);
                try {
                  const res = await assessmentApi.getQuizAttempts(q.id, q.title, 0, 5);
                  collected.push(...res.attempts);
                } catch {
                  // Bỏ qua nếu chưa có lần thi hoặc lỗi mạng đơn lẻ
                }
              }),
            );
          }),
        );
      } catch {
        // Bỏ qua nếu không tải được chi tiết khóa
      }
    }),
  );

  return collected.sort((a, b) => {
    const tA = a.submittedAt || a.startedAt || '';
    const tB = b.submittedAt || b.startedAt || '';
    return tB.localeCompare(tA);
  });
}
