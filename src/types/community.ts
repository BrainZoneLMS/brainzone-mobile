export interface CourseReview {
  id: string;
  studentId?: string;
  authorName: string;
  authorInitials: string;
  rating: number;
  comment: string;
  createdAtLabel?: string;
  isOwn?: boolean;
  isEdited?: boolean;
}

export interface ReviewBreakdownRow {
  stars: number;
  percent: number;
  count: number;
}

export interface ReviewSummary {
  courseId: string;
  averageRating: number;
  totalReviews: number;
  breakdown: ReviewBreakdownRow[];
}

export interface QaAnswer {
  id: string;
  parentId?: string | null;
  authorName: string;
  authorInitials: string;
  roleLabel: string;
  isInstructorAnswer?: boolean;
  content: string;
  timeAgoLabel: string;
}

export interface QaThread {
  id: string;
  authorName: string;
  authorInitials: string;
  authorRole?: string;
  title?: string;
  question: string;
  videoTimestampLabel?: string;
  videoTimestampSeconds?: number;
  timeAgoLabel: string;
  isPinned?: boolean;
  isResolved?: boolean;
  isMine?: boolean;
  answersCount?: number;
  answers: QaAnswer[];
}
