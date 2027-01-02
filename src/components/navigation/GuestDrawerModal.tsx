import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getInitials } from '../../api/mappers';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { COLORS, RADIUS, SHADOWS } from '../../theme/tokens';
import { AppButton } from '../common/AppButton';
import { AppIcon, AppIconName } from '../common/AppIcon';
import { Avatar } from '../common/Tag';

export type DrawerRouteTarget =
  | 'HomeGuest'
  | 'CoursesCatalog'
  | 'Dashboard'
  | 'Progress'
  | 'Certificates'
  | 'Settings'
  | 'QuizList'
  | 'Notifications'
  | 'UseCases'
  | 'AuthLogin'
  | 'AuthRegister'
  | 'AuthForgot'
  | 'Logout';

interface GuestDrawerModalProps {
  visible: boolean;
  onClose: () => void;
  onNavigate: (target: DrawerRouteTarget) => void;
}

export const GuestDrawerModal: React.FC<GuestDrawerModalProps> = ({
  visible,
  onClose,
  onNavigate,
}) => {
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated } = useAuth();
  const { unreadCount } = useNotifications();

  const navigateAndClose = (target: DrawerRouteTarget) => {
    onClose();
    onNavigate(target);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={[styles.drawer, { paddingTop: Math.max(insets.top, 12) }]}>
          <View style={styles.header}>
            <View style={styles.brand}>
              <View style={styles.brandMark}>
                <AppIcon name="layers" size={18} color={COLORS.white} />
              </View>
              <Text style={styles.brandText}>STUDIO.LMS</Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Đóng menu"
              style={styles.closeBtn}
            >
              <AppIcon name="close" size={18} color={COLORS.ink700} />
            </Pressable>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.userCard}>
              <Avatar
                initials={isAuthenticated ? getInitials(user?.fullName, 'HV') : 'G'}
                avatarUrl={isAuthenticated ? user?.avatarUrl : undefined}
                size="md"
              />
              <View style={styles.userInfo}>
                <Text style={styles.userName} numberOfLines={1}>
                  {isAuthenticated ? user?.fullName || 'Học viên' : 'Khách truy cập'}
                </Text>
                <View style={styles.userRoleRow}>
                  <Text style={styles.userRole}>
                    {isAuthenticated ? user?.email || 'Đã đăng nhập' : 'Khám phá LMS'}
                  </Text>
                  <View style={styles.freeBadge}>
                    <Text style={styles.freeBadgeText}>
                      {isAuthenticated ? 'Học viên' : 'Miễn phí'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <Text style={styles.sectionLabel}>ĐIỀU HƯỚNG CHÍNH</Text>
            <View style={styles.navList}>
              <DrawerRow
                icon="home"
                label="Trang chủ"
                active
                onPress={() => navigateAndClose('HomeGuest')}
              />
              <DrawerRow
                icon="courses"
                label="Khoá học"
                onPress={() => navigateAndClose('CoursesCatalog')}
              />
              <DrawerRow
                icon="user"
                label="Trang cá nhân"
                onPress={() => navigateAndClose(isAuthenticated ? 'Dashboard' : 'AuthLogin')}
              />
              <DrawerRow
                icon="progress"
                label="Tiến độ học tập"
                onPress={() => navigateAndClose(isAuthenticated ? 'Progress' : 'AuthLogin')}
              />
              <DrawerRow
                icon="certificate"
                label="Chứng chỉ của tôi"
                onPress={() => navigateAndClose(isAuthenticated ? 'Certificates' : 'AuthLogin')}
              />
              <DrawerRow
                icon="settings"
                label="Cài đặt & Hồ sơ"
                onPress={() => navigateAndClose(isAuthenticated ? 'Settings' : 'AuthLogin')}
              />
            </View>

            <Text style={styles.sectionLabel}>KHÁM PHÁ THÊM</Text>
            <View style={styles.navList}>
              <DrawerRow
                icon="quiz"
                label="Phòng quiz"
                onPress={() => navigateAndClose(isAuthenticated ? 'QuizList' : 'AuthLogin')}
              />
              <DrawerRow
                icon="bell"
                label="Thông báo"
                badge={unreadCount > 0 ? String(unreadCount) : undefined}
                onPress={() => navigateAndClose(isAuthenticated ? 'Notifications' : 'AuthLogin')}
              />
              {!isAuthenticated ? (
                <DrawerRow
                  icon="key"
                  label="Quên mật khẩu"
                  onPress={() => navigateAndClose('AuthForgot')}
                />
              ) : null}
              <DrawerRow
                icon="schema"
                label="Sơ đồ chức năng"
                onPress={() => navigateAndClose('UseCases')}
              />
            </View>
          </ScrollView>

          {!isAuthenticated ? (
            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <AppButton
                title="Đăng ký miễn phí"
                variant="primary"
                block
                onPress={() => navigateAndClose('AuthRegister')}
              />
              <AppButton
                title="Đăng nhập"
                variant="outlineInk"
                block
                onPress={() => navigateAndClose('AuthLogin')}
              />
            </View>
          ) : (
            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <AppButton
                title="Vào góc học tập"
                variant="primary"
                block
                onPress={() => navigateAndClose('Dashboard')}
              />
              <AppButton
                title="Đăng xuất"
                variant="outline"
                block
                leftIcon={<AppIcon name="logout" size={16} color={COLORS.red500} />}
                onPress={() => navigateAndClose('Logout')}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

interface DrawerRowProps {
  icon: AppIconName;
  label: string;
  badge?: string;
  active?: boolean;
  onPress: () => void;
}

const DrawerRow: React.FC<DrawerRowProps> = ({ icon, label, badge, active, onPress }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.navItem,
      active && styles.navItemActive,
      pressed && styles.navItemPressed,
    ]}
  >
    <AppIcon name={icon} size={19} color={active ? COLORS.red500 : COLORS.ink700} />
    <Text style={[styles.navItemText, active && styles.navItemTextActive]}>{label}</Text>
    {badge ? (
      <View style={styles.navBadge}>
        <Text style={styles.navBadgeText}>{badge}</Text>
      </View>
    ) : null}
  </Pressable>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.backdrop,
  },
  drawer: {
    width: 304,
    maxWidth: '84%',
    backgroundColor: COLORS.white,
    height: '100%',
    ...SHADOWS.popover,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.red500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingTop: 12,
  },
  userCard: {
    marginHorizontal: 14,
    marginBottom: 14,
    padding: 12,
    backgroundColor: COLORS.bgSoft,
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  userRoleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  userRole: {
    flex: 1,
    fontSize: 11,
    color: COLORS.ink500,
  },
  freeBadge: {
    backgroundColor: COLORS.green50,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  freeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.green600,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.ink300,
    letterSpacing: 0.6,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  navList: {
    paddingHorizontal: 10,
    marginBottom: 12,
    gap: 2,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: RADIUS.sm,
  },
  navItemActive: {
    backgroundColor: COLORS.red50,
  },
  navItemPressed: {
    backgroundColor: COLORS.bgSoft,
  },
  navItemText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.ink700,
  },
  navItemTextActive: {
    color: COLORS.red500,
    fontWeight: '700',
  },
  navBadge: {
    backgroundColor: COLORS.red500,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  navBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.line200,
    gap: 8,
  },
});
