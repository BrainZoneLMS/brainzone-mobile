import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { courseApi } from '../../api/courseApi';
import { enrollmentApi } from '../../api/enrollmentApi';
import { extractErrorMessage } from '../../api/mappers';
import { AppIcon } from '../../components/common/AppIcon';
import { EmptyState } from '../../components/common/EmptyState';
import { TopBar } from '../../components/common/TopBar';
import { useAuth } from '../../context/AuthContext';
import { RootStackParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { styles } from './QuizListScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'QuizList'>;

interface QuizListGroup {
  courseId: string;
  groupTitle: string;
  countLabel: string;
  items: Array<{
    id: string;
    title: string;
    chapterLabel: string;
    accent: 'red' | 'blue' | 'gold';
    orderLabel: string;
  }>;
}

const ACCENTS: Array<'red' | 'blue' | 'gold'> = ['red', 'blue', 'gold'];

export const QuizListScreen: React.FC<Props> = ({ navigation }) => {
  const { isAuthenticated } = useAuth();
  const [groups, setGroups] = useState<QuizListGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadQuizzes = useCallback(
    async (isRefresh = false) => {
      if (!isAuthenticated) {
        setGroups([]);
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);

      try {
        const enrollPage = await enrollmentApi.getMyEnrollments({ size: 20 });
        const loadedGroups: QuizListGroup[] = [];

        await Promise.all(
          enrollPage.items.map(async (enr, gIdx) => {
            try {
              const detail = await courseApi.getCourseById(enr.courseId);
              const items: QuizListGroup['items'] = [];

              await Promise.all(
                detail.chapters.map(async (ch) => {
                  const quizzes =
                    ch.quizzes && ch.quizzes.length > 0
                      ? ch.quizzes
                      : await courseApi.getChapterQuizzes(ch.id).catch(() => []);
                  quizzes.forEach((q) => {
                    items.push({
                      id: q.id,
                      title: q.title,
                      chapterLabel: `${ch.title}${q.durationMinutes ? ` · ${q.durationMinutes} phút` : ''}`,
                      accent: ACCENTS[gIdx % ACCENTS.length],
                      orderLabel: String(items.length + 1).padStart(2, '0'),
                    });
                  });
                }),
              );

              if (items.length > 0) {
                loadedGroups.push({
                  courseId: enr.courseId,
                  groupTitle: detail.title,
                  countLabel: `${items.length} bài`,
                  items,
                });
              }
            } catch {
              // Bỏ qua nếu không lấy được chương của khóa học
            }
          }),
        );

        setGroups(loadedGroups);
      } catch (err) {
        setErrorMsg(extractErrorMessage(err, 'Không thể tải danh sách bài quiz.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAuthenticated],
  );

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title="Phòng quiz"
        leftIcon="back"
        leftAccessibilityLabel="Quay lại"
        onLeftPress={() => navigation.goBack()}
        rightElement={
          <Pressable
            onPress={() => navigation.navigate('StudentTabs', { screen: 'DashboardTab' })}
            accessibilityLabel="Trang cá nhân"
            style={styles.topUserBtn}
          >
            <AppIcon name="user" size={19} color={COLORS.ink900} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadQuizzes(true)} />
        }
      >
        <View style={styles.introSection}>
          <Text style={commonStyles.eyebrow}>KIỂM TRA KIẾN THỨC</Text>
          <Text style={styles.introTitle}>Chọn bài quiz để bắt đầu</Text>
          <Text style={commonStyles.mutedText}>
            Các bài kiểm tra thuộc những khóa học bạn đã ghi danh.
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator color={COLORS.red500} style={{ marginVertical: 28 }} />
        ) : errorMsg ? (
          <EmptyState icon="quiz" title="Lỗi tải quiz" description={errorMsg} />
        ) : groups.length === 0 ? (
          <EmptyState
            icon="quiz"
            title="Chưa có bài quiz nào"
            description="Ghi danh vào một khóa học có bài kiểm tra để bắt đầu làm bài."
          />
        ) : (
          groups.map((group) => (
            <View key={group.courseId} style={styles.groupSection}>
              <View style={commonStyles.sectionHeaderRow}>
                <Text style={styles.groupTitle} numberOfLines={1}>
                  {group.groupTitle}
                </Text>
                <Text style={styles.groupCount}>{group.countLabel}</Text>
              </View>

              <View style={styles.quizList}>
                {group.items.map((quiz) => (
                  <Pressable
                    key={quiz.id}
                    onPress={() =>
                      navigation.navigate('Quiz', { quizId: quiz.id, courseId: group.courseId })
                    }
                    style={({ pressed }) => [styles.quizCard, pressed && styles.quizCardPressed]}
                  >
                    <View
                      style={[
                        styles.quizIcon,
                        quiz.accent === 'red' && styles.quizIconRed,
                        quiz.accent === 'blue' && styles.quizIconBlue,
                        quiz.accent === 'gold' && styles.quizIconGold,
                      ]}
                    >
                      <Text
                        style={[
                          styles.quizIconText,
                          {
                            color:
                              quiz.accent === 'red'
                                ? COLORS.red500
                                : quiz.accent === 'blue'
                                  ? COLORS.blue600
                                  : COLORS.gold700,
                          },
                        ]}
                      >
                        {quiz.orderLabel}
                      </Text>
                    </View>

                    <View style={styles.quizCardBody}>
                      <Text style={styles.quizCardTitle} numberOfLines={1}>
                        {quiz.title}
                      </Text>
                      <Text style={styles.quizCardMeta} numberOfLines={1}>
                        {quiz.chapterLabel}
                      </Text>
                    </View>

                    <AppIcon name="chevronRight" size={18} color={COLORS.ink300} />
                  </Pressable>
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};
