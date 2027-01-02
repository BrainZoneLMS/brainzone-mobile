import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { enrollmentApi } from '../../api/enrollmentApi';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { CourseThumb } from '../../components/common/CourseThumb';
import { EmptyState } from '../../components/common/EmptyState';
import { ProgressBar } from '../../components/common/Tag';
import { TopBar } from '../../components/common/TopBar';
import { useAuth } from '../../context/AuthContext';
import { RootStackParamList, StudentTabParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS, RADIUS } from '../../theme/tokens';
import { EnrollmentItem } from '../../types/enrollment';
import { QuizAttemptHistoryItem } from '../../types/quiz';
import { computeStudentStats, fetchRecentQuizAttemptsForEnrollments } from '../../utils/studentStats';
import { styles } from './ProgressScreen.styles';

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<StudentTabParamList, 'ProgressTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const ProgressScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { user } = useAuth();

  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizAttemptHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProgress = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const page = await enrollmentApi.getMyEnrollments({ size: 50 });
      setEnrollments(page.items);
      const attempts = await fetchRecentQuizAttemptsForEnrollments(page.items, 6);
      setQuizHistory(attempts);
    } catch {
      // Giữ UI ổn định
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProgress();
    }, [loadProgress]),
  );

  const stats = useMemo(() => computeStudentStats(enrollments, user), [enrollments, user]);

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title="Tiến độ học tập"
        leftIcon="back"
        leftAccessibilityLabel="Quay lại"
        onLeftPress={() => navigation.navigate('DashboardTab')}
      />

      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadProgress(true)} />
        }
      >
        <View style={styles.statRow}>
          <View style={styles.statBox}>
            <AppIcon name="clock" size={18} color={COLORS.red500} />
            <Text style={styles.statStrong}>{stats.totalDurationLabel}</Text>
            <Text style={styles.statLabel}>Tổng thời lượng học</Text>
          </View>

          <View style={styles.statBox}>
            <AppIcon name="courses" size={18} color={COLORS.ink700} />
            <Text style={styles.statStrong}>{stats.inProgressCount}</Text>
            <Text style={styles.statLabel}>Khoá đang học</Text>
          </View>

          <View style={styles.statBox}>
            <AppIcon name="checkCircle" size={18} color={COLORS.green600} />
            <Text style={styles.statStrong}>{stats.completedCount}</Text>
            <Text style={styles.statLabel}>Đã hoàn thành</Text>
          </View>
        </View>

        <View style={commonStyles.section}>
          <View style={commonStyles.sectionHeaderRow}>
            <Text style={commonStyles.sectionTitle}>Khoá học đã ghi danh</Text>
          </View>
          {loading && enrollments.length === 0 ? (
            <ActivityIndicator color={COLORS.red500} style={{ marginVertical: 20 }} />
          ) : enrollments.length === 0 ? (
            <EmptyState
              icon="courses"
              title="Chưa ghi danh khoá học"
              description="Ghi danh một khoá học để theo dõi tiến độ học tập tại đây."
            />
          ) : (
            <View style={styles.courseStack}>
              {enrollments.map((enr) => (
                <Pressable
                  key={enr.id}
                  onPress={() =>
                    navigation.navigate('Learning', {
                      courseId: enr.courseId,
                      lessonId: enr.lastAccessedLessonId,
                    })
                  }
                  style={[commonStyles.card, styles.courseCard]}
                >
                  <CourseThumb
                    topic={enr.topic}
                    imageUrl={enr.thumbnailUrl}
                    size={56}
                    borderRadius={RADIUS.md}
                    iconSize={22}
                  />
                  <View style={commonStyles.flex1Min0}>
                    <Text style={styles.courseTitle} numberOfLines={2}>
                      {enr.courseTitle}
                    </Text>
                    <View style={styles.progressRow}>
                      <View style={{ flex: 1 }}>
                        <ProgressBar percent={enr.progressPercent} />
                      </View>
                      <Text style={styles.progressPct}>{enr.progressPercent}%</Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={commonStyles.sectionCompactTop}>
          <View style={commonStyles.sectionHeaderRow}>
            <Text style={commonStyles.sectionTitle}>Lịch sử làm bài kiểm tra</Text>
          </View>
          <View style={[commonStyles.card, styles.historyCard]}>
            {quizHistory.length === 0 ? (
              <Text style={[commonStyles.mutedText, { paddingVertical: 14 }]}>
                Chưa có lượt làm bài kiểm tra nào.
              </Text>
            ) : (
              quizHistory.map((attempt, idx) => (
                <View
                  key={`${attempt.quizId}-${attempt.id}-${idx}`}
                  style={[
                    styles.historyRow,
                    idx === quizHistory.length - 1 && styles.historyRowLast,
                  ]}
                >
                  <View style={commonStyles.flex1Min0}>
                    <Text style={styles.historyTitle}>{attempt.quizTitle}</Text>
                    <Text style={styles.historyMeta}>
                      {attempt.dateLabel} · {attempt.attemptLabel}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.historyScore,
                      { color: attempt.passed ? COLORS.green600 : COLORS.gold700 },
                    ]}
                  >
                    {attempt.scoreLabel}
                  </Text>
                  <AppButton
                    title="Làm lại"
                    size="sm"
                    variant="outline"
                    onPress={() => navigation.navigate('Quiz', { quizId: attempt.quizId })}
                  />
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};
