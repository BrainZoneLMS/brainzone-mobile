import AsyncStorage from '@react-native-async-storage/async-storage';
import { OfflineProgressItem } from '../types/enrollment';

const OFFLINE_QUEUE_KEY = 'brainzone_offline_progress_queue';
const NOTES_PREFIX = 'brainzone_lesson_notes_';
const MAX_BATCH_SIZE = 50;

export const offlineQueueStorage = {
  async enqueueProgress(item: OfflineProgressItem): Promise<void> {
    const current = await this.getPendingProgress();
    const filtered = current.filter((x) => x.lessonId !== item.lessonId);
    filtered.push(item);
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(filtered));
  },

  async getPendingProgress(): Promise<OfflineProgressItem[]> {
    const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  async getNextBatch(): Promise<OfflineProgressItem[]> {
    const items = await this.getPendingProgress();
    return items.slice(0, MAX_BATCH_SIZE);
  },

  async removeSyncedLessons(lessonIds: string[]): Promise<void> {
    const current = await this.getPendingProgress();
    const idSet = new Set(lessonIds);
    const remaining = current.filter((item) => !idSet.has(item.lessonId));
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  },

  async saveCourseNote(courseId: string, content: string): Promise<void> {
    await AsyncStorage.setItem(`${NOTES_PREFIX}${courseId}`, content);
  },

  async getCourseNote(courseId: string): Promise<string> {
    const raw = await AsyncStorage.getItem(`${NOTES_PREFIX}${courseId}`);
    return raw ?? '';
  },
};
