import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { courseApi } from '../../api/courseApi';
import { extractErrorMessage } from '../../api/mappers';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { EmptyState } from '../../components/common/EmptyState';
import { TopBar } from '../../components/common/TopBar';
import { CourseCard } from '../../components/course/CourseCard';
import { DrawerRouteTarget, GuestDrawerModal } from '../../components/navigation/GuestDrawerModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { CategoryItem, CourseItem } from '../../types/course';
import { styles } from './HomeGuestScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'HomeGuest'>;

export const HomeGuestScreen: React.FC<Props> = ({ navigation }) => {
  const { isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [featuredCourses, setFeaturedCourses] = useState<CourseItem[]>([]);
  const [totalCourses, setTotalCourses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadHomeData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg(null);

    try {
      const [cats, coursesPage] = await Promise.all([
        courseApi.getCategories(),
        courseApi.getCourses({ sort: 'rating', page: 0, size: 4 }),
      ]);
      setCategories(cats);
      setFeaturedCourses(coursesPage.items);
      setTotalCourses(coursesPage.totalElements);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Không thể kết nối máy chủ khóa học.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  const handleDrawerNavigate = (target: DrawerRouteTarget) => {
    switch (target) {
      case 'HomeGuest':
        return;
      case 'CoursesCatalog':
        navigation.navigate('CoursesCatalog');
        return;
      case 'Dashboard':
        navigation.navigate('StudentTabs', { screen: 'DashboardTab' });
        return;
      case 'Progress':
        navigation.navigate('StudentTabs', { screen: 'ProgressTab' });
        return;
      case 'Certificates':
        navigation.navigate('StudentTabs', { screen: 'CertificatesTab' });
        return;
      case 'Settings':
        navigation.navigate('StudentTabs', { screen: 'ProfileTab' });
        return;
      case 'QuizList':
        navigation.navigate('QuizList');
        return;
      case 'Notifications':
        navigation.navigate('Notifications');
        return;
      case 'UseCases':
        navigation.navigate('UseCases');
        return;
      case 'AuthLogin':
        navigation.navigate('Auth', { initialTab: 'login' });
        return;
      case 'AuthRegister':
        navigation.navigate('Auth', { initialTab: 'register' });
        return;
      case 'AuthForgot':
        navigation.navigate('Auth', { initialTab: 'login', initialSubView: 'forgot' });
        return;
      case 'Logout':
        setTimeout(() => setLogoutModalOpen(true), 160);
        return;
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutModalOpen(false);
      showToast('Đã đăng xuất khỏi tài khoản.');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <View testID="home-guest-screen" style={commonStyles.screen}>
      <TopBar
        plain
        leftIcon="menu"
        leftAccessibilityLabel="Mở menu"
        onLeftPress={() => setDrawerOpen(true)}
        titleAlign="left"
        customTitle={
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <AppIcon name="layers" size={18} color={COLORS.white} />
            </View>
            <Text style={styles.brandText}>STUDIO.LMS</Text>
          </View>
        }
        rightElement={
          <Pressable
            onPress={() =>
              isAuthenticated
                ? navigation.navigate('StudentTabs', { screen: 'DashboardTab' })
                : navigation.navigate('Auth', { initialTab: 'login' })
            }
            accessibilityLabel={isAuthenticated ? 'Trang cá nhân' : 'Đăng nhập'}
            style={styles.topActionBtn}
          >
            <AppIcon name="user" size={20} color={COLORS.ink900} />
          </Pressable>
        }
      />

      <GuestDrawerModal
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={handleDrawerNavigate}
      />

      <ConfirmModal
        visible={logoutModalOpen}
        title="Đăng xuất"
        description="Bạn có chắc muốn đăng xuất khỏi tài khoản LMS hiện tại?"
        confirmLabel="Đăng xuất"
        icon="logout"
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutModalOpen(false)}
      />

      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadHomeData(true)} />
        }
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroBadge}>
            <AppIcon name="star" size={12} color={COLORS.white} />
            <Text style={styles.heroBadgeText}>E-LEARNING TIÊU CHUẨN MỚI</Text>
          </View>
          <Text style={styles.heroTitle}>
            Học mọi lúc, mọi nơi —{'\n'}
            <Text style={styles.heroTitleAccent}>Nâng tầm tri thức</Text>
          </Text>
          <Text style={styles.heroSubtitle}>
            Khám phá các khoá học trực tuyến chất lượng cao từ hệ thống BrainZone LMS.
          </Text>
          <View style={styles.heroActions}>
            <AppButton
              title="Khám phá ngay"
              variant="primary"
              block
              onPress={() => navigation.navigate('CoursesCatalog')}
            />
            {!isAuthenticated ? (
              <AppButton
                title="Đăng ký miễn phí"
                variant="outlineInk"
                block
                style={styles.heroOutlineBtn}
                textStyle={styles.heroOutlineBtnText}
                onPress={() => navigation.navigate('Auth', { initialTab: 'register' })}
              />
            ) : (
              <AppButton
                title="Vào góc học tập"
                variant="outlineInk"
                block
                style={styles.heroOutlineBtn}
                textStyle={styles.heroOutlineBtnText}
                onPress={() => navigation.navigate('StudentTabs', { screen: 'DashboardTab' })}
              />
            )}
          </View>
        </View>

        {/* Stat strip */}
        <View style={styles.statStrip}>
          <View style={styles.statCell}>
            <Text style={styles.statStrong}>{totalCourses || featuredCourses.length}</Text>
            <Text style={styles.statLabel}>Khoá học hiện có</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statStrong}>{categories.length}</Text>
            <Text style={styles.statLabel}>Danh mục đào tạo</Text>
          </View>
        </View>

        {/* Categories */}
        <View style={commonStyles.section}>
          <View style={commonStyles.sectionHeaderRow}>
            <Text style={commonStyles.sectionTitle}>Danh mục nổi bật</Text>
          </View>
          {loading && categories.length === 0 ? (
            <ActivityIndicator color={COLORS.red500} style={{ marginVertical: 16 }} />
          ) : categories.length === 0 ? (
            <EmptyState
              icon="courses"
              title="Chưa có danh mục"
              description={errorMsg || 'Kéo xuống để tải lại danh mục từ máy chủ.'}
            />
          ) : (
            <View style={styles.catGrid}>
              {categories.slice(0, 6).map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() =>
                    navigation.navigate('CoursesCatalog', {
                      categoryId: cat.id,
                      initialCategory: cat.name,
                    })
                  }
                  style={styles.catItem}
                >
                  <View style={styles.catIconWrap}>
                    <AppIcon name={cat.iconName} size={18} color={COLORS.red500} />
                  </View>
                  <Text style={styles.catName} numberOfLines={1}>
                    {cat.name}
                  </Text>
                  <Text style={styles.catCount}>{cat.courseCountLabel}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Popular Courses */}
        <View style={commonStyles.sectionCompactTop}>
          <View style={commonStyles.sectionHeaderRow}>
            <Text style={commonStyles.sectionTitle}>Khoá học nổi bật</Text>
            <Pressable onPress={() => navigation.navigate('CoursesCatalog')}>
              <Text style={commonStyles.sectionLink}>Xem tất cả</Text>
            </Pressable>
          </View>
          {loading && featuredCourses.length === 0 ? (
            <ActivityIndicator color={COLORS.red500} style={{ marginVertical: 20 }} />
          ) : errorMsg && featuredCourses.length === 0 ? (
            <EmptyState
              icon="search"
              title="Không tải được khoá học"
              description={errorMsg}
            />
          ) : featuredCourses.length === 0 ? (
            <EmptyState
              icon="courses"
              title="Chưa có khoá học nào"
              description="Danh sách khoá học đang được cập nhật."
            />
          ) : (
            <View style={styles.featuredStack}>
              {featuredCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  variant="featured"
                  onPress={() => navigation.navigate('CourseDetail', { courseId: course.id })}
                />
              ))}
            </View>
          )}
        </View>

        {/* Why LMS */}
        <View style={commonStyles.sectionCompactTop}>
          <View style={commonStyles.sectionHeaderRow}>
            <Text style={commonStyles.sectionTitle}>Tại sao chọn LMS?</Text>
          </View>
          <View style={styles.featureList}>
            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <AppIcon name="certificate" size={20} color={COLORS.red500} />
              </View>
              <View style={styles.featureBody}>
                <Text style={styles.featureTitle}>Chứng chỉ số uy tín</Text>
                <Text style={styles.featureDesc}>
                  Xác thực trực tuyến bằng UUID và chữ ký số sau khi hoàn thành khoá học.
                </Text>
              </View>
            </View>
            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <AppIcon name="clock" size={20} color={COLORS.red500} />
              </View>
              <View style={styles.featureBody}>
                <Text style={styles.featureTitle}>Đồng bộ tiến độ đa thiết bị</Text>
                <Text style={styles.featureDesc}>
                  Tiếp tục bài giảng đúng mốc thời gian đã dừng trên web hoặc mobile.
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerCopy}>© 2026 BrainZone LMS. All rights reserved.</Text>
          <Pressable onPress={() => navigation.navigate('UseCases')}>
            <Text style={styles.sysLink}>Xem sơ đồ chức năng hệ thống →</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
};
