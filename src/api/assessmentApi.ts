import {
  QuestionType,
  QuizAttemptHistoryItem,
  QuizOverview,
  QuizQuestion,
  QuizSubmitResult,
} from '../types/quiz';
import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import { formatRelativeTime, unwrapApiData, withNotFoundFallback } from './mappers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

export interface QuizStartResponse {
  attemptId: string;
  quizId: string;
  attemptNumber: number;
  durationMinutes: number;
  remainingSeconds: number;
  totalQuestions: number;
  questions: QuizQuestion[];
}

export interface QuizAnswerSubmission {
  questionId: string;
  selectedAnswerIds: string[];
}

export interface QuizAttemptsHistoryResponse {
  quizId: string;
  maxRetakes: number;
  remainingRetakes: number;
  bestScore: number;
  hasPassed: boolean;
  attempts: QuizAttemptHistoryItem[];
}

function mapQuizQuestion(q: AnyRecord, idx: number): QuizQuestion {
  const rawOptions: AnyRecord[] = Array.isArray(q?.answers)
    ? q.answers
    : Array.isArray(q?.options)
      ? q.options
      : [];
  const rawType = String(q?.questionType || q?.type || 'SINGLE_CHOICE').toUpperCase();
  const type: QuestionType =
    rawType === 'MULTIPLE_CHOICE' || rawType === 'TRUE_FALSE' ? rawType : 'SINGLE_CHOICE';

  return {
    id: String(q?.questionId || q?.id || `q-${idx}`),
    question: String(q?.questionText || q?.title || q?.content || q?.question || ''),
    type,
    points: q?.points != null ? Number(q.points) : 1,
    displayOrder: q?.displayOrder != null ? Number(q.displayOrder) : idx + 1,
    options: rawOptions.map((ans, aIdx) => ({
      answerId: String(ans?.answerId || ans?.id || `ans-${idx}-${aIdx}`),
      answerText: String(ans?.answerText || ans?.text || ans?.content || ''),
      displayOrder: ans?.displayOrder != null ? Number(ans.displayOrder) : aIdx + 1,
    })),
    explanation: q?.explanation ? String(q.explanation) : undefined,
  };
}

function mapSubmitResult(raw: AnyRecord): QuizSubmitResult {
  const details: AnyRecord[] = Array.isArray(raw?.reviewDetails) ? raw.reviewDetails : [];
  return {
    attemptId: String(raw?.attemptId || raw?.id || ''),
    quizId: String(raw?.quizId || ''),
    attemptNumber: Number(raw?.attemptNumber ?? 1),
    status: String(raw?.status || 'COMPLETED'),
    totalScore: Number(raw?.totalScore ?? raw?.score ?? 0),
    maxScore: Number(raw?.maxScore ?? 0),
    scorePercent: Number(raw?.scorePercent ?? 0),
    passingScorePercent: Number(raw?.passingScorePercent ?? 80),
    passed: Boolean(raw?.passed),
    bestScore: Number(raw?.bestScore ?? raw?.totalScore ?? 0),
    isBestScoreUpdated: Boolean(raw?.isBestScoreUpdated),
    isAutoSubmitted: Boolean(raw?.isAutoSubmitted),
    submittedAt: raw?.submittedAt ? String(raw.submittedAt) : undefined,
    certificateUuid: raw?.certificateUuid || raw?.certificateId ? String(raw.certificateUuid || raw.certificateId) : undefined,
    reviewDetails: details.map((rev) => ({
      questionId: String(rev?.questionId || ''),
      questionText: rev?.questionText ? String(rev.questionText) : undefined,
      questionType: rev?.questionType ? String(rev.questionType) : undefined,
      isCorrect: Boolean(rev?.isCorrect),
      points: rev?.points != null ? Number(rev.points) : undefined,
      scoreEarned: rev?.scoreEarned != null ? Number(rev.scoreEarned) : undefined,
      selectedAnswerIds: Array.isArray(rev?.selectedAnswerIds) ? rev.selectedAnswerIds.map(String) : [],
      correctAnswerIds: Array.isArray(rev?.correctAnswerIds) ? rev.correctAnswerIds.map(String) : [],
      explanation: rev?.explanation ? String(rev.explanation) : undefined,
    })),
  };
}

export const assessmentApi = {
  async getQuizOverview(quizId: string): Promise<QuizOverview> {
    const res = await withNotFoundFallback(
      () => apiClient.get(API_ENDPOINTS.ASSESSMENT.QUIZ_OVERVIEW(quizId)),
      () => apiClient.get(API_ENDPOINTS.ASSESSMENT.QUIZ_OVERVIEW_FALLBACK(quizId)),
    );
    const data = unwrapApiData<AnyRecord>(res);
    return {
      quizId: String(data?.quizId || data?.id || quizId),
      title: String(data?.title || 'Bài kiểm tra kiến thức'),
      description: data?.description ? String(data.description) : undefined,
      durationMinutes: Number(data?.durationMinutes ?? 15),
      passingScorePercent: Number(data?.passingScorePercent ?? data?.passingScore ?? 80),
      totalQuestions: Number(data?.totalQuestions ?? 0),
      maxScore: Number(data?.maxScore ?? data?.totalQuestions ?? 0),
      maxRetakes: Number(data?.maxRetakes ?? 3),
      attemptsUsed: Number(data?.attemptsUsed ?? 0),
      remainingRetakes: Number(data?.remainingRetakes ?? data?.remainingAttempts ?? 1),
      bestScore: Number(data?.bestScore ?? 0),
      hasPassed: Boolean(data?.hasPassed),
      canStart: data?.canStart !== false,
      activeAttemptId: data?.activeAttemptId ? String(data.activeAttemptId) : null,
    };
  },

  async startQuiz(quizId: string): Promise<QuizStartResponse> {
    const res = await apiClient.post(API_ENDPOINTS.ASSESSMENT.START_QUIZ(quizId));
    const data = unwrapApiData<AnyRecord>(res);
    const qList: AnyRecord[] = Array.isArray(data?.questions)
      ? data.questions
      : Array.isArray(data)
        ? data
        : [];
    const durationMinutes = Number(data?.durationMinutes ?? 15);
    const remainingSeconds =
      data?.remainingSeconds != null ? Number(data.remainingSeconds) : durationMinutes * 60;

    return {
      attemptId: String(data?.attemptId || data?.id || ''),
      quizId: String(data?.quizId || quizId),
      attemptNumber: Number(data?.attemptNumber ?? 1),
      durationMinutes,
      remainingSeconds,
      totalQuestions: Number(data?.totalQuestions ?? qList.length),
      questions: qList.map((q, idx) => mapQuizQuestion(q, idx)),
    };
  },

  async saveDraftAnswer(
    attemptId: string,
    questionId: string,
    selectedAnswerIds: string[],
  ): Promise<void> {
    await apiClient.put(API_ENDPOINTS.ASSESSMENT.SAVE_ANSWER(attemptId), {
      questionId,
      selectedAnswerIds,
    });
  },

  async submitQuiz(
    attemptId: string,
    answers: QuizAnswerSubmission[],
  ): Promise<QuizSubmitResult> {
    const res = await apiClient.post(API_ENDPOINTS.ASSESSMENT.SUBMIT_QUIZ(attemptId), {
      answers,
    });
    return mapSubmitResult(unwrapApiData<AnyRecord>(res));
  },

  async autoSubmitQuiz(
    attemptId: string,
    answers: QuizAnswerSubmission[] = [],
  ): Promise<QuizSubmitResult> {
    const res = await apiClient.post(API_ENDPOINTS.ASSESSMENT.AUTO_SUBMIT_QUIZ(attemptId), {
      answers,
    });
    return mapSubmitResult(unwrapApiData<AnyRecord>(res));
  },

  async getQuizAttempts(
    quizId: string,
    quizTitle = 'Bài kiểm tra',
    page = 0,
    size = 20,
  ): Promise<QuizAttemptsHistoryResponse> {
    const res = await apiClient.get(API_ENDPOINTS.ASSESSMENT.QUIZ_ATTEMPTS(quizId), {
      params: { page, size },
    });
    const outer = unwrapApiData<AnyRecord>(res);
    const inner = outer?.data && typeof outer.data === 'object' ? (outer.data as AnyRecord) : outer;
    const rawAttempts: AnyRecord[] = Array.isArray(inner?.attempts)
      ? inner.attempts
      : Array.isArray(outer?.attempts)
        ? outer.attempts
        : Array.isArray(inner)
          ? inner
          : [];

    const attempts: QuizAttemptHistoryItem[] = rawAttempts.map((att, idx) => {
      const totalScore = Number(att?.totalScore ?? att?.score ?? 0);
      const maxScore = Number(att?.maxScore ?? 10);
      const scorePercent = Number(att?.scorePercent ?? (maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0));
      const attemptNumber = Number(att?.attemptNumber ?? idx + 1);
      const timestamp = att?.submittedAt || att?.startedAt;
      return {
        id: String(att?.attemptId || att?.id || `att-${idx}`),
        attemptId: String(att?.attemptId || att?.id || ''),
        quizId,
        quizTitle,
        attemptNumber,
        totalScore,
        maxScore,
        scorePercent,
        dateLabel: timestamp ? formatRelativeTime(timestamp) : 'Gần đây',
        attemptLabel: `Lần ${attemptNumber}`,
        scoreLabel: maxScore > 0 ? `${totalScore}/${maxScore}` : `${scorePercent}%`,
        passed: Boolean(att?.passed),
        status: String(att?.status || 'COMPLETED'),
        startedAt: att?.startedAt ? String(att.startedAt) : undefined,
        submittedAt: att?.submittedAt ? String(att.submittedAt) : undefined,
      };
    });

    return {
      quizId: String(inner?.quizId || quizId),
      maxRetakes: Number(inner?.maxRetakes ?? 1),
      remainingRetakes: Number(inner?.remainingRetakes ?? 0),
      bestScore: Number(inner?.bestScore ?? 0),
      hasPassed: Boolean(inner?.hasPassed),
      attempts,
    };
  },

  async getAttemptDetail(attemptId: string): Promise<QuizSubmitResult> {
    const res = await apiClient.get(API_ENDPOINTS.ASSESSMENT.ATTEMPT_DETAIL(attemptId));
    return mapSubmitResult(unwrapApiData<AnyRecord>(res));
  },

  async verifyCertificate(
    certCode: string,
  ): Promise<{ valid: boolean; courseTitle?: string; studentName?: string; issuedAt?: string }> {
    const res = await apiClient.get(API_ENDPOINTS.ASSESSMENT.VERIFY_CERTIFICATE(certCode));
    const data = unwrapApiData<AnyRecord>(res);
    return {
      valid: data?.valid !== false,
      courseTitle: data?.courseName || data?.courseTitle,
      studentName: data?.studentName,
      issuedAt: data?.issuedAt,
    };
  },
};
