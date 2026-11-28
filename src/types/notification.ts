export type NotificationCategory =
  | 'COURSE'
  | 'ENROLLMENT'
  | 'ASSESSMENT'
  | 'COMMUNITY'
  | 'SYSTEM';

export interface AppNotification {
  id: string;
  title?: string;
  message: string;
  timeLabel: string;
  typeLabel: string;
  category: NotificationCategory;
  isRead: boolean;
  createdAt?: string;
  data?: Record<string, unknown>;
}
