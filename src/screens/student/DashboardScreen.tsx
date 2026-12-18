import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { enrollmentApi } from '../../api/enrollmentApi';
import { getInitials } from '../../api/mappers';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { CourseThumb } from '../../components/common/CourseThumb';
import { EmptyState } from '../../components/common/EmptyState';
import { Avatar, ProgressBar } from '../../components/common/Tag';
import { TopBar } from '../../components/common/TopBar';
import { NotificationPopoverModal } from '../../components/notifications/NotificationPopoverModal';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { RootStackParamList, StudentTabParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS, RADIUS } from '../../theme/tokens';
import { EnrollmentItem } from '../../types/enrollment';
import { QuizAttemptHistoryItem } from '../../types/quiz';
import { computeStudentStats, fetchRecentQuizAttemptsForEnrollments } from '../../utils/studentStats';
import { styles } from './DashboardScreen.styles';

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<StudentTabParamList, 'DashboardTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { user } = useAuth();
  const { unreadCount, refreshNotifications } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);

  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [recentQuizzes, setRecentQuizzes] = useState<QuizAttemptHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const page = await enrollmentApi.getMyEnrollments({ size: 50 });
      setEnrollments(page.items);
      refreshNotifications().catch(() => {});
      const quizzes = await fetchRecentQuizAttemptsForEnrollments(page.items, 4);
      setRecentQuizzes(quizzes.slice(0, 3));
    } catch {
      // Giữ UI ổn định nếu tạm lỗi mạng
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshNotifications]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard]),
  );

  const stats = useMemo(() => computeStudentStats(enrollments, user), [enrollments, user]);
  const continueCourses = useMemo(
    () => enrollments.filter((e) => e.status !== 'COMPLETED' && e.status !== 'CANCELLED').slice(0, 3),
    [enrollments],
  );

  const fullName = user?.fullName || 'Học viên';
  const initials = getInitials(fullName, 'HV');

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title="Trang cá nhân"
        leftIcon="home"
        leftAccessibilityLabel="Trang chủ LMS"
        onLeftPress={() => navigation.navigate('HomeGuest')}
        rightElement={
          <View style={styles.topRightActions}>
            <Pressable
              onPress={() => setNotifOpen(true)}
              accessibilityLabel="Thông báo"
              style={styles.bellBtn}
            >
              <AppIcon name="bell" size={19} color={COLORS.ink900} />
              {unreadCount > 0 ? (
                <View style={styles.badgeDot}>
                  <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('ProfileTab')}
              accessibilityLabel="Cài đặt"
              style={styles.bellBtn}
            >
              <AppIcon name="settings" size={19} color={COLORS.ink900} />
            </Pressable>
          </View>
        }
      />

      <NotificationPopoverModal
        visible={notifOpen}
        onClose={() => setNotifOpen(false)}
        onViewAll={() => navigation.navigate('Notifications')}
      />

      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadDashboard(true)} />
        }
      >
        {/* Greeting */}
        <View style={styles.greetingSection}>
          <Avatar initials={initials} avatarUrl={user?.avatarUrl} size="lg" />
          <View style={commonStyles.flex1Min0}>
            <Text style={styles.greetingTitle}>Chào {fullName}!</Text>
            <Text style={commonStyles.mutedText}>Hôm nay bạn muốn học gì nào?</Text>
          </View>
        </View>

        {/* 3 KPI stats */}
        <View style={styles.statRow}>
          <Pressable
            onPress={() => navigation.navigate('ProgressTab')}
            style={styles.statBox}
          >
            <AppIcon name="courses" size={18} color={COLORS.red500} />
            <Text style={styles.statStrong}>{stats.inProgressCount}</Text>
            <Text style={styles.statLabel}>Đang học</Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('ProgressTab')}
            style={styles.statBox}
          >
            <AppIcon name="checkCircle" size={18} color={COLORS.green600} />
            <Text style={styles.statStrong}>{stats.completedCount}</Text>
            <Text style={styles.statLabel}>Hoàn thành</Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('CertificatesTab')}
            style={styles.statBox}
          >
            <AppIcon name="certificate" size={18} color={COLORS.gold500} />
            <Text style={styles.statStrong}>{stats.certificateCount}</Text>
            <Text style={styles.statLabel}>Chứng chỉ</Text>
          </Pressable>
        </View>

        {/* Continue Learning */}
        <View style={commonStyles.sectionCompactTop}>
          <View style={commonStyles.sectionHeaderRow}>
            <Text style={commonStyles.sectionTitle}>Tiếp tục học</Text>
            <Pressable onPress={() => navigation.navigate('ProgressTab')}>
              <Text style={commonStyles.sectionLink}>Xem tất cả</Text>
            </Pressable>
          </View>

          {loading && enrollments.length === 0 ? (
            <ActivityIndicator color={COLORS.red500} style={{ marginVertical: 20 }} />
          ) : continueCourses.length === 0 ? (
            <EmptyState
              icon="courses"
              title="Bạn chưa có khoá học đang học"
              description="Khám phá danh mục để ghi danh khoá học đầu tiên."
            />
          ) : (
            <View style={styles.continueStack}>
              {continueCourses.map((enr) => (
                <Pressable
                  key={enr.id}
                  onPress={() =>
                    navigation.navigate('Learning', {
                      courseId: enr.courseId,
                      lessonId: enr.lastAccessedLessonId,
                    })
                  }
                  style={[commonStyles.card, styles.continueCard]}
                >
                  <CourseThumb
                    topic={enr.topic}
                    imageUrl={enr.thumbnailUrl}
                    size={60}
                    borderRadius={RADIUS.md}
                    iconSize={24}
                  />
                  <View style={commonStyles.flex1Min0}>
                    <Text style={styles.continueTitle} numberOfLines={1}>
                      {enr.courseTitle}
                    </Text>
                    <View style={styles.progressRow}>
                      <View style={{ flex: 1 }}>
                        <ProgressBar percent={enr.progressPercent} />
                      </View>
                      <Text style={styles.progressPct}>{enr.progressPercent}%</Text>
                    </View>
                    <Text style={commonStyles.mutedText} numberOfLines={1}>
                      {enr.totalLessons > 0
                        ? `${enr.completedLessons}/${enr.totalLessons} bài`
                        : enr.instructorName || 'Đang học'}
                    </Text>
                  </View>
                  <AppButton
                    title="Tiếp tục"
                    size="sm"
                    variant="primary"
                    onPress={() =>
                      navigation.navigate('Learning', {
                        courseId: enr.courseId,
                        lessonId: enr.lastAccessedLessonId,
                      })
                    }
                  />
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Recent Quiz Results */}
        <View style={commonStyles.sectionCompactTop}>
          <View style={commonStyles.sectionHeaderRow}>
            <Text style={commonStyles.sectionTitle}>Kết quả kiểm tra gần đây</Text>
            <Pressable onPress={() => navigation.navigate('ProgressTab')}>
              <Text style={commonStyles.sectionLink}>Xem lịch sử</Text>
            </Pressable>
          </View>

          <View style={[commonStyles.card, commonStyles.cardPad]}>
            {recentQuizzes.length === 0 ? (
              <Text style={commonStyles.mutedText}>
                Chưa có bài kiểm tra nào được hoàn thành.
              </Text>
            ) : (
              recentQuizzes.map((quiz, idx) => (
                <Pressable
                  key={`${quiz.quizId}-${quiz.id}-${idx}`}
                  onPress={() => navigation.navigate('Quiz', { quizId: quiz.quizId })}
                  style={[
                    styles.quizResultRow,
                    idx < recentQuizzes.length - 1 && styles.quizResultRowBorder,
                  ]}
                >
                  <Text style={styles.quizResultTitle} numberOfLines={1}>
                    {quiz.quizTitle}
                  </Text>
                  <Text
                    style={[
                      styles.quizResultScore,
                      !quiz.passed && { color: COLORS.gold700 },
                    ]}
                  >
                    {quiz.scoreLabel}
                  </Text>
                </Pressable>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};
