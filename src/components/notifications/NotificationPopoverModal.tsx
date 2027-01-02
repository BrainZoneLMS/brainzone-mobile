import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotifications } from '../../context/NotificationContext';
import { useToast } from '../../context/ToastContext';
import { COLORS, RADIUS, SHADOWS } from '../../theme/tokens';
import { AppIcon } from '../common/AppIcon';

interface NotificationPopoverModalProps {
  visible: boolean;
  onClose: () => void;
  onViewAll: () => void;
}

export const NotificationPopoverModal: React.FC<NotificationPopoverModalProps> = ({
  visible,
  onClose,
  onViewAll,
}) => {
  const insets = useSafeAreaInsets();
  const { notifications, markAsRead, markAllAsRead, dismissNotification } = useNotifications();
  const { showToast } = useToast();

  const unreadItems = notifications.filter((item) => !item.isRead);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.popover, { top: Math.max(insets.top + 52, 62) }]}>
          <View style={styles.head}>
            <Text style={styles.headTitle}>Thông báo</Text>
            <Pressable
              onPress={async () => {
                await markAllAsRead();
                showToast('Đã đánh dấu tất cả thông báo là đã đọc.');
              }}
            >
              <Text style={styles.actionText}>Đánh dấu tất cả đã đọc</Text>
            </Pressable>
          </View>

          {unreadItems.length === 0 ? (
            <Text style={styles.emptyText}>Không có thông báo chưa đọc.</Text>
          ) : (
            <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={false}>
              {unreadItems.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => markAsRead(item.id)}
                  style={styles.item}
                >
                  <View style={styles.dot} />
                  <View style={styles.itemBody}>
                    <Text style={styles.itemMsg}>{item.message}</Text>
                    <Text style={styles.itemTime}>{item.timeLabel}</Text>
                  </View>
                  <Pressable
                    onPress={() => dismissNotification(item.id)}
                    hitSlop={6}
                    style={styles.itemClose}
                  >
                    <AppIcon name="close" size={12} color={COLORS.ink500} />
                  </Pressable>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <Pressable
            onPress={() => {
              onClose();
              onViewAll();
            }}
            style={styles.footer}
          >
            <Text style={styles.actionText}>Xem tất cả thông báo</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  popover: {
    position: 'absolute',
    right: 12,
    width: 300,
    maxWidth: '92%',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.md,
    padding: 6,
    ...SHADOWS.popover,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
  },
  headTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  actionText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.red500,
    paddingVertical: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    borderRadius: RADIUS.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.red500,
    marginTop: 5,
  },
  itemBody: {
    flex: 1,
    minWidth: 0,
  },
  itemMsg: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 17,
    color: COLORS.ink900,
  },
  itemTime: {
    fontSize: 11,
    color: COLORS.ink500,
    marginTop: 2,
  },
  itemClose: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    paddingVertical: 18,
    paddingHorizontal: 8,
    color: COLORS.ink500,
    fontSize: 12,
    textAlign: 'center',
  },
  listScroll: {
    maxHeight: 300,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.line200,
    alignItems: 'center',
    paddingVertical: 8,
  },
});
