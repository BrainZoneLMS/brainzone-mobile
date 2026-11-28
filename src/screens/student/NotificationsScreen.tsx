import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { AppIcon } from '../../components/common/AppIcon';
import { EmptyState } from '../../components/common/EmptyState';
import { Tag } from '../../components/common/Tag';
import { TopBar } from '../../components/common/TopBar';
import { useNotifications } from '../../context/NotificationContext';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { NotificationCategory } from '../../types/notification';
import { styles } from './NotificationsScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;
type FilterTab = 'all' | 'unread';
type CategoryFilter = 'ALL' | NotificationCategory;

const CATEGORY_TABS: Array<{ key: CategoryFilter; label: string }> = [
  { key: 'ALL', label: 'Tất cả loại' },
  { key: 'COURSE', label: 'Khóa học' },
  { key: 'ENROLLMENT', label: 'Ghi danh' },
  { key: 'ASSESSMENT', label: 'Kiểm tra' },
  { key: 'COMMUNITY', label: 'Cộng đồng' },
  { key: 'SYSTEM', label: 'Hệ thống' },
];

export const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const {
    notifications,
    unreadCount,
    isLoading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    dismissNotification,
  } = useNotifications();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [category, setCategory] = useState<CategoryFilter>('ALL');

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const visibleList = useMemo(
    () =>
      notifications.filter((item) => {
        if (filter === 'unread' && item.isRead) return false;
        if (category !== 'ALL' && item.category !== category) return false;
        return true;
      }),
    [filter, category, notifications],
  );

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title="Thông báo"
        leftIcon="back"
        leftAccessibilityLabel="Quay lại"
        onLeftPress={() => navigation.goBack()}
        rightElement={
          <Pressable
            onPress={async () => {
              await markAllAsRead();
              showToast('Đã đánh dấu tất cả thông báo là đã đọc.');
            }}
            accessibilityLabel="Đánh dấu tất cả đã đọc"
            style={styles.markAllBtn}
          >
            <AppIcon name="doubleCheck" size={19} color={COLORS.ink900} />
          </Pressable>
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={() => refreshNotifications()} />
        }
      >
        <View style={styles.headingRow}>
          <View>
            <Text style={commonStyles.eyebrow}>TRUNG TÂM THÔNG BÁO</Text>
            <Text style={styles.headingTitle}>Cập nhật mới nhất</Text>
          </View>
          <Tag label={`${unreadCount} chưa đọc`} variant="red" />
        </View>

        <View style={styles.filterRow}>
          <Pressable
            onPress={() => setFilter('all')}
            style={[styles.filterPill, filter === 'all' && styles.filterPillActive]}
          >
            <Text
              style={[
                styles.filterPillText,
                filter === 'all' && styles.filterPillTextActive,
              ]}
            >
              Tất cả
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setFilter('unread')}
            style={[styles.filterPill, filter === 'unread' && styles.filterPillActive]}
          >
            <Text
              style={[
                styles.filterPillText,
                filter === 'unread' && styles.filterPillTextActive,
              ]}
            >
              Chưa đọc
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {CATEGORY_TABS.map((cat) => (
            <Pressable
              key={cat.key}
              onPress={() => setCategory(cat.key)}
              style={[styles.filterPill, category === cat.key && styles.filterPillActive]}
            >
              <Text
                style={[
                  styles.filterPillText,
                  category === cat.key && styles.filterPillTextActive,
                ]}
              >
                {cat.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.listWrap}>
          {visibleList.length === 0 ? (
            <EmptyState
              icon="bell"
              title="Không có thông báo trong mục này"
              description="Các thông báo mới về khóa học, quiz và chứng chỉ sẽ hiển thị tại đây."
            />
          ) : (
            visibleList.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => {
                  if (!item.isRead) markAsRead(item.id);
                }}
                style={[styles.row, !item.isRead && styles.rowUnread]}
              >
                <View style={[styles.rowIcon, item.isRead && styles.rowIconRead]}>
                  <Text
                    style={[
                      styles.rowIconText,
                      item.isRead && styles.rowIconTextRead,
                    ]}
                  >
                    {item.isRead ? '✓' : '!'}
                  </Text>
                </View>

                <View style={commonStyles.flex1Min0}>
                  <View style={styles.rowTop}>
                    <Tag label={item.typeLabel} variant="red" />
                    <Text style={styles.rowTime}>{item.timeLabel}</Text>
                  </View>
                  <Text style={styles.rowMessage}>{item.message}</Text>
                </View>

                <Pressable
                  onPress={() =>
                    item.isRead ? dismissNotification(item.id) : markAsRead(item.id)
                  }
                  style={styles.markBtn}
                >
                  <Text
                    style={[
                      styles.markBtnText,
                      item.isRead && styles.markBtnTextRead,
                    ]}
                  >
                    {item.isRead ? 'Xóa' : 'Đọc'}
                  </Text>
                </Pressable>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
};
