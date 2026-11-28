export const API_ENDPOINTS = {
  // Auth & User Profile (Guest + Common)
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    REGISTER: '/api/v1/auth/register',
    VERIFY_OTP: '/api/v1/auth/verify-otp',
    RESEND_OTP: '/api/v1/auth/resend-otp',
    FORGOT_PASSWORD: '/api/v1/auth/forgot-password',
    RESET_PASSWORD: '/api/v1/auth/reset-password',
    REFRESH_TOKEN: '/api/v1/auth/refresh-token',
    LOGOUT: '/api/v1/auth/logout',
    CHANGE_PASSWORD_FALLBACK: '/api/v1/auth/change-password',
  },
  USER: {
    ME: '/api/v1/users/me',
    ME_FALLBACK: '/api/v1/user/me',
    AVATAR_PRESIGNED: '/api/v1/users/me/avatar/presigned-url',
    AVATAR_PRESIGNED_FALLBACK: '/api/v1/user/me/avatar/presigned-url',
    AVATAR_MULTIPART: '/api/v1/users/me/avatar',
    AVATAR_MULTIPART_FALLBACK: '/api/v1/user/me/avatar',
    CHANGE_PASSWORD: '/api/v1/users/me/change-password',
    CHANGE_PASSWORD_FALLBACK: '/api/v1/user/me/change-password',
  },

  // Catalog & Content (Guest + Student)
  COURSE: {
    CATEGORIES: '/api/v1/categories',
    CATEGORY_DETAIL: (id: string) => `/api/v1/categories/${id}`,
    COURSES: '/api/v1/courses',
    COURSE_DETAIL: (courseId: string) => `/api/v1/courses/${courseId}`,
    PREVIEW_LESSON: (courseId: string, lessonId: string) =>
      `/api/v1/courses/${courseId}/preview-lessons/${lessonId}`,
    CHAPTER_QUIZZES: (chapterId: string) => `/api/v1/courses/chapters/${chapterId}/quizzes`,
    LESSON_VIDEO: (courseId: string, lessonId: string) =>
      `/api/v1/courses/${courseId}/lessons/${lessonId}/video`,
    LESSON_DETAIL: (lessonId: string) => `/api/v1/lessons/${lessonId}`,
  },

  // Enrollment, Progress, Streaming & Certificates (Student + Public Cert Verify)
  ENROLLMENT: {
    ENROLL: (courseId: string) => `/api/v1/courses/${courseId}/enroll`,
    ENROLL_FALLBACK: '/api/v1/enrollments',
    MY_ENROLLMENTS: '/api/v1/me/enrollments',
    MY_ENROLLMENTS_FALLBACK: '/api/v1/enrollments/me',
    STATUS: (courseId: string) => `/api/v1/courses/${courseId}/enrollment-status`,
    PROGRESS: (courseId: string) => `/api/v1/courses/${courseId}/progress`,
    PROGRESS_BY_ENROLLMENT_FALLBACK: (enrollmentId: string) =>
      `/api/v1/enrollments/${enrollmentId}/progress`,
    PLAYBACK_SESSION: (lessonId: string) => `/api/v1/courses/lessons/${lessonId}/playback-session`,
    PLAYBACK_SESSION_FALLBACK: (lessonId: string) => `/api/v1/lessons/${lessonId}/playback-session`,
    HEARTBEAT: (lessonId: string) => `/api/v1/courses/lessons/${lessonId}/heartbeat`,
    HEARTBEAT_FALLBACK: (lessonId: string) => `/api/v1/lessons/${lessonId}/heartbeat`,
    COMPLETE_LESSON: (lessonId: string) => `/api/v1/courses/lessons/${lessonId}/complete`,
    COMPLETE_LESSON_FALLBACK: (lessonId: string) => `/api/v1/lessons/${lessonId}/complete`,
    SYNC_PROGRESS: '/api/v1/courses/progress/sync',
    SYNC_PROGRESS_FALLBACK: '/api/v1/progress/sync',
    CERTIFICATE_DETAIL: (uuid: string) => `/api/v1/certificates/${encodeURIComponent(uuid)}`,
    CERTIFICATE_VERIFY_FALLBACK: (uuid: string) =>
      `/api/v1/certificates/verify/${encodeURIComponent(uuid)}`,
    CERTIFICATE_DOWNLOAD: (uuid: string) =>
      `/api/v1/certificates/${encodeURIComponent(uuid)}/download`,
  },

  // Assessment / Quiz (Student)
  ASSESSMENT: {
    QUIZ_OVERVIEW: (quizId: string) => `/api/v1/quizzes/${quizId}/overview`,
    QUIZ_OVERVIEW_FALLBACK: (quizId: string) => `/api/v1/quizzes/${quizId}`,
    START_QUIZ: (quizId: string) => `/api/v1/quizzes/${quizId}/start`,
    SAVE_ANSWER: (attemptId: string) => `/api/v1/quizzes/attempts/${attemptId}/answers`,
    SUBMIT_QUIZ: (attemptId: string) => `/api/v1/quizzes/attempts/${attemptId}/submit`,
    AUTO_SUBMIT_QUIZ: (attemptId: string) => `/api/v1/quizzes/attempts/${attemptId}/auto-submit`,
    QUIZ_ATTEMPTS: (quizId: string) => `/api/v1/quizzes/${quizId}/attempts`,
    ATTEMPT_DETAIL: (attemptId: string) => `/api/v1/quizzes/attempts/${attemptId}`,
    VERIFY_CERTIFICATE: (certCode: string) =>
      `/api/v1/certificates/verify/${encodeURIComponent(certCode)}`,
  },

  // Community: Reviews, Lesson Q&A, Course Announcements (Guest Read + Student Write)
  COMMUNITY: {
    REVIEWS: (courseId: string) => `/api/v1/courses/${courseId}/reviews`,
    REVIEWS_SUMMARY: (courseId: string) => `/api/v1/courses/${courseId}/reviews/summary`,
    MY_REVIEW: (courseId: string) => `/api/v1/courses/${courseId}/reviews/me`,
    QA_THREADS: (lessonId: string) => `/api/v1/lessons/${lessonId}/qa/threads`,
    QA_THREAD_DETAIL: (threadId: string) => `/api/v1/qa/threads/${threadId}`,
    QA_ANSWERS: (threadId: string) => `/api/v1/qa/threads/${threadId}/answers`,
    QA_RESOLVE: (threadId: string) => `/api/v1/qa/threads/${threadId}/resolve`,
    ANNOUNCEMENTS: (courseId: string) => `/api/v1/courses/${courseId}/announcements`,
  },

  // Notification Center (Common Authenticated)
  NOTIFICATION: {
    LIST: '/api/v1/notifications',
    UNREAD_COUNT: '/api/v1/notifications/unread-count',
    DETAIL: (id: string) => `/api/v1/notifications/${encodeURIComponent(id)}`,
    MARK_READ: (id: string) => `/api/v1/notifications/${encodeURIComponent(id)}/read`,
    MARK_ALL_READ: '/api/v1/notifications/read-all',
    DELETE: (id: string) => `/api/v1/notifications/${encodeURIComponent(id)}`,
  },
} as const;
