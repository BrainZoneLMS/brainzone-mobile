export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE';

export interface QuizAnswerOption {
  answerId: string;
  answerText: string;
  displayOrder: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  type: QuestionType;
  points?: number;
  displayOrder?: number;
  options: QuizAnswerOption[];
  explanation?: string;
}

export interface QuizOverview {
  quizId: string;
  title: string;
  description?: string;
  durationMinutes: number;
  passingScorePercent: number;
  totalQuestions: number;
  maxScore: number;
  maxRetakes: number;
  attemptsUsed: number;
  remainingRetakes: number;
  bestScore: number;
  hasPassed: boolean;
  canStart: boolean;
  activeAttemptId?: string | null;
}

export interface QuizAttemptHistoryItem {
  id: string;
  attemptId: string;
  quizId: string;
  quizTitle: string;
  attemptNumber: number;
  totalScore: number;
  maxScore: number;
  scorePercent: number;
  dateLabel: string;
  attemptLabel: string;
  scoreLabel: string;
  passed: boolean;
  status: string;
  startedAt?: string;
  submittedAt?: string;
}

export interface QuizReviewDetail {
  questionId: string;
  questionText?: string;
  questionType?: string;
  isCorrect: boolean;
  points?: number;
  scoreEarned?: number;
  selectedAnswerIds: string[];
  correctAnswerIds: string[];
  explanation?: string;
}

export interface QuizSubmitResult {
  attemptId: string;
  quizId: string;
  attemptNumber: number;
  status: string;
  totalScore: number;
  maxScore: number;
  scorePercent: number;
  passingScorePercent: number;
  passed: boolean;
  bestScore: number;
  isBestScoreUpdated?: boolean;
  isAutoSubmitted?: boolean;
  submittedAt?: string;
  certificateUuid?: string;
  reviewDetails: QuizReviewDetail[];
}
