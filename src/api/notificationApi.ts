import { AppNotification, NotificationCategory } from '../types/notification';
import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import { mapNotification, normalizePage, PagedResult, unwrapApiData } from './mappers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

export const notificationApi = {
  async getNotifications(params?: {
    isRead?: boolean;
    type?: NotificationCategory | 'ALL';
    page?: number;
    size?: number;
  }): Promise<PagedResult<AppNotification>> {
    const query: AnyRecord = {
      page: params?.page ?? 0,
      size: params?.size ?? 30,
      sort: 'createdAt,desc',
    };
    if (typeof params?.isRead === 'boolean') query.isRead = params.isRead;
    if (params?.type && params.type !== 'ALL') query.type = params.type;

    const res = await apiClient.get(API_ENDPOINTS.NOTIFICATION.LIST, { params: query });
    const page = normalizePage<AnyRecord>(res, query.size);
    return {
      ...page,
      items: page.items.map(mapNotification),
    };
  },

  async getUnreadCount(): Promise<number> {
    const res = await apiClient.get(API_ENDPOINTS.NOTIFICATION.UNREAD_COUNT);
    const data = unwrapApiData<AnyRecord | number>(res);
    if (typeof data === 'number') return data;
    return Number(data?.unreadCount ?? data?.count ?? 0);
  },

  async getNotificationById(id: string): Promise<AppNotification> {
    const res = await apiClient.get(API_ENDPOINTS.NOTIFICATION.DETAIL(id));
    return mapNotification(unwrapApiData<AnyRecord>(res));
  },

  async markAsRead(id: string): Promise<void> {
    await apiClient.patch(API_ENDPOINTS.NOTIFICATION.MARK_READ(id), null);
  },

  async markAllAsRead(): Promise<void> {
    await apiClient.patch(API_ENDPOINTS.NOTIFICATION.MARK_ALL_READ, null);
  },

  async deleteNotification(id: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.NOTIFICATION.DELETE(id));
  },
};
