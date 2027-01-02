import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { communityApi } from '../../api/communityApi';
import { courseApi } from '../../api/courseApi';
import { enrollmentApi } from '../../api/enrollmentApi';
import { extractErrorMessage } from '../../api/mappers';
import { Accordion } from '../../components/common/Accordion';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { AppInput } from '../../components/common/AppInput';
import { CourseThumb } from '../../components/common/CourseThumb';
import { EmptyState } from '../../components/common/EmptyState';
import { UnderlineTabBar } from '../../components/common/SegmentedTabs';
import { Avatar, ProgressBar, Tag } from '../../components/common/Tag';
import { TopBar } from '../../components/common/TopBar';
import { LessonPreviewSheet } from '../../components/course/LessonPreviewSheet';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { CourseReview, ReviewSummary } from '../../types/community';
import { CourseItem, LessonSummary } from '../../types/course';
import { CourseProgressDetail } from '../../types/enrollment';
import { styles } from './CourseDetailScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'CourseDetail'>;
type DetailTab = 'overview' | 'content' | 'reviews';

export const CourseDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const courseId = route.params.courseId;

  const [course, setCourse] = useState<CourseItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [progressDetail, setProgressDetail] = useState<CourseProgressDetail | null>(null);

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [previewLesson, setPreviewLesson] = useState<LessonSummary | null>(null);

  const [reviews, setReviews] = useState<CourseReview[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  const [myReview, setMyReview] = useState<CourseReview | null>(null);
  const [selectedStars, setSelectedStars] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const currentUserId = user?.userId || user?.id;

  const loadCourseDetail = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [detail, summary, revPage] = await Promise.all([
        courseApi.getCourseById(courseId),
        communityApi.getReviewSummary(courseId).catch(() => null),
        communityApi.getCourseReviews(courseId, { page: 0, size: 20, currentUserId }).catch(() => null),
      ]);

      // Bổ sung quiz của từng chương từ BFF nếu chưa có sẵn
      const enrichedChapters = await Promise.all(
        detail.chapters.map(async (ch) => {
          if (ch.quizzes && ch.quizzes.length > 0) return ch;
          try {
            const quizzes = await courseApi.getChapterQuizzes(ch.id);
            return { ...ch, quizzes };
          } catch {
            return ch;
          }
        }),
      );
      const firstQuizId =
        enrichedChapters.find((ch) => ch.quizzes && ch.quizzes.length > 0)?.quizzes?.[0]?.id ||
        detail.defaultQuizId;

      setCourse({ ...detail, chapters: enrichedChapters, defaultQuizId: firstQuizId });
      if (summary) setReviewSummary(summary);
      if (revPage) setReviews(revPage.items);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Không thể tải thông tin khóa học.'));
    } finally {
      setLoading(false);
    }
  }, [courseId, currentUserId]);

  useEffect(() => {
    loadCourseDetail();
  }, [loadCourseDetail]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!isAuthenticated) {
        setIsEnrolled(false);
        setProgressDetail(null);
        setMyReview(null);
        return () => {
          active = false;
        };
      }

      (async () => {
        try {
          const status = await enrollmentApi.getEnrollmentStatus(courseId);
          if (!active) return;
          setIsEnrolled(status.isEnrolled);

          if (status.isEnrolled) {
            const [prog, mine] = await Promise.all([
              enrollmentApi.getCourseProgress(courseId).catch(() => null),
              communityApi.getMyReview(courseId, currentUserId).catch(() => null),
            ]);
            if (!active) return;
            if (prog) setProgressDetail(prog);
            if (mine) {
              setMyReview(mine);
              setSelectedStars(mine.rating);
              setReviewText(mine.comment);
            }
          }
        } catch {
          // Bỏ qua nếu chưa ghi danh
        }
      })();

      return () => {
        active = false;
      };
    }, [courseId, isAuthenticated, currentUserId]),
  );

  const unlockedSet = useMemo(
    () => new Set(progressDetail?.unlockedLessonIds ?? []),
    [progressDetail?.unlockedLessonIds],
  );
  const completedSet = useMemo(
    () => new Set(progressDetail?.completedLessonIds ?? []),
    [progressDetail?.completedLessonIds],
  );

  const isLessonLocked = (lesson: LessonSummary, idx: number, chIdx: number): boolean => {
    if (isEnrolled) {
      if (progressDetail) {
        if (!progressDetail.isSequential) return false;
        if (completedSet.has(lesson.id) || unlockedSet.has(lesson.id)) return false;
        return !(chIdx === 0 && idx === 0);
      }
      return false;
    }
    return !lesson.isFreePreview;
  };

  const handleLessonPress = (lesson: LessonSummary, locked: boolean) => {
    if (locked) {
      showToast(
        isEnrolled
          ? 'Bài học này sẽ mở khoá sau khi hoàn thành bài trước đó.'
          : 'Vui lòng ghi danh khóa học hoặc chọn bài "Học thử".',
      );
      return;
    }
    if (lesson.type === 'quiz' && lesson.quizId) {
      if (!isAuthenticated) {
        navigation.navigate('Auth', { initialTab: 'login' });
        return;
      }
      navigation.navigate('Quiz', { quizId: lesson.quizId, courseId });
      return;
    }
    if (!isEnrolled && lesson.isFreePreview) {
      setPreviewLesson(lesson);
      return;
    }
    navigation.navigate('Learning', { courseId, lessonId: lesson.id, preview: !isEnrolled });
  };

  const handleActionCta = async () => {
    if (!isAuthenticated) {
      showToast('Vui lòng đăng nhập để ghi danh khóa học.');
      navigation.navigate('Auth', { initialTab: 'login' });
      return;
    }
    if (isEnrolled) {
      navigation.navigate('Learning', {
        courseId,
        lessonId: progressDetail?.lastAccessedLessonId,
      });
      return;
    }

    setEnrolling(true);
    try {
      await enrollmentApi.enrollCourse(courseId);
      setIsEnrolled(true);
      showToast('Ghi danh thành công! Bắt đầu học ngay.');
      navigation.navigate('Learning', { courseId });
    } catch (err) {
      Alert.alert('Ghi danh thất bại', extractErrorMessage(err));
    } finally {
      setEnrolling(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!isAuthenticated) {
      navigation.navigate('Auth', { initialTab: 'login' });
      return;
    }
    if (!isEnrolled) {
      Alert.alert('Chưa thể đánh giá', 'Bạn cần ghi danh vào khóa học để gửi đánh giá.');
      return;
    }
    if (!selectedStars) {
      Alert.alert('Chưa chọn sao', 'Vui lòng chọn số sao để đánh giá.');
      return;
    }
    const comment = reviewText.trim();
    if (!comment) {
      Alert.alert('Thiếu nhận xét', 'Vui lòng nhập nội dung nhận xét.');
      return;
    }

    setSubmittingReview(true);
    try {
      const saved = myReview
        ? await communityApi.updateMyReview(courseId, { rating: selectedStars, comment }, currentUserId)
        : await communityApi.createMyReview(courseId, { rating: selectedStars, comment }, currentUserId);
      setMyReview(saved);
      showToast(myReview ? 'Đã cập nhật đánh giá của bạn.' : 'Đã gửi đánh giá của bạn.');

      const [summary, revPage] = await Promise.all([
        communityApi.getReviewSummary(courseId).catch(() => null),
        communityApi.getCourseReviews(courseId, { page: 0, size: 20, currentUserId }).catch(() => null),
      ]);
      if (summary) setReviewSummary(summary);
      if (revPage) setReviews(revPage.items);
    } catch (err) {
      Alert.alert('Lỗi gửi đánh giá', extractErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteMyReview = async () => {
    if (!myReview) return;
    try {
      await communityApi.deleteMyReview(courseId);
      setMyReview(null);
      setSelectedStars(0);
      setReviewText('');
      showToast('Đã xóa đánh giá của bạn.');
      const [summary, revPage] = await Promise.all([
        communityApi.getReviewSummary(courseId).catch(() => null),
        communityApi.getCourseReviews(courseId, { page: 0, size: 20, currentUserId }).catch(() => null),
      ]);
      if (summary) setReviewSummary(summary);
      if (revPage) setReviews(revPage.items);
    } catch (err) {
      Alert.alert('Lỗi xóa đánh giá', extractErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <View style={commonStyles.screen}>
        <TopBar
          title="Chi tiết khoá học"
          leftIcon="back"
          leftAccessibilityLabel="Quay lại"
          onLeftPress={() => navigation.goBack()}
        />
        <ActivityIndicator color={COLORS.red500} style={{ marginTop: 48 }} />
      </View>
    );
  }

  if (!course || errorMsg) {
    return (
      <View style={commonStyles.screen}>
        <TopBar
          title="Chi tiết khoá học"
          leftIcon="back"
          leftAccessibilityLabel="Quay lại"
          onLeftPress={() => navigation.goBack()}
        />
        <EmptyState
          icon="courses"
          title="Không tìm thấy khoá học"
          description={errorMsg || 'Khoá học không tồn tại hoặc đã bị ẩn.'}
        />
      </View>
    );
  }

  const displayRating = reviewSummary?.averageRating || course.rating;
  const displayReviewCount = reviewSummary?.totalReviews ?? course.reviewCount;
  const breakdownRows = reviewSummary?.breakdown ?? [
    { stars: 5, percent: 0, count: 0 },
    { stars: 4, percent: 0, count: 0 },
    { stars: 3, percent: 0, count: 0 },
    { stars: 2, percent: 0, count: 0 },
    { stars: 1, percent: 0, count: 0 },
  ];

  const renderChapterList = () =>
    course.chapters.map((chapter, chIdx) => (
      <Accordion
        key={chapter.id}
        title={`${chapter.title} (${chapter.lessons.length} bài)`}
        defaultOpen={chIdx === 0}
      >
        {chapter.lessons.map((lesson, lIdx) => {
          const locked = isLessonLocked(lesson, lIdx, chIdx);
          const done = completedSet.has(lesson.id);
          return (
            <Pressable
              key={lesson.id}
              testID={`lesson-row-${lesson.id}`}
              onPress={() => handleLessonPress(lesson, locked)}
              style={styles.lessonRow}
            >
              <View style={styles.lessonIcon}>
                <AppIcon
                  name={done ? 'checkCircle' : locked ? 'lock' : lesson.type === 'quiz' ? 'quiz' : 'play'}
                  size={13}
                  color={done ? COLORS.green600 : locked ? COLORS.ink300 : COLORS.ink700}
                />
              </View>
              <Text
                style={[styles.lessonTitle, locked && styles.lessonTitleLocked]}
                numberOfLines={2}
              >
                {lesson.title}
              </Text>
              {lesson.isFreePreview && !isEnrolled ? <Tag label="Học thử" variant="green" /> : null}
              <Text style={styles.lessonMeta}>{lesson.durationLabel}</Text>
            </Pressable>
          );
        })}
        {chapter.quizzes?.map((quiz) => (
          <Pressable
            key={quiz.id}
            onPress={() => {
              if (!isAuthenticated) {
                navigation.navigate('Auth', { initialTab: 'login' });
                return;
              }
              navigation.navigate('Quiz', { quizId: quiz.id, courseId });
            }}
            style={styles.lessonRow}
          >
            <View style={styles.lessonIcon}>
              <AppIcon name="quiz" size={13} color={COLORS.red500} />
            </View>
            <Text style={styles.lessonTitle} numberOfLines={2}>
              {quiz.title}
            </Text>
            <Tag label="Quiz" variant="red" />
          </Pressable>
        ))}
      </Accordion>
    ));

  const firstPreviewLesson = course.chapters
    .flatMap((ch) => ch.lessons)
    .find((l) => l.isFreePreview);

  return (
    <View style={commonStyles.screen}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={{ paddingTop: insets.top, backgroundColor: COLORS.navy950 }}>
          <CourseThumb
            topic={course.topic}
            imageUrl={course.thumbnailUrl}
            width="100%"
            height={200}
            borderRadius={0}
            iconSize={48}
          >
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityLabel="Quay lại"
              style={styles.heroBackBtn}
            >
              <AppIcon name="back" size={20} color={COLORS.white} />
            </Pressable>

            <View style={styles.heroPlayOverlay}>
              <Pressable
                onPress={() => {
                  if (firstPreviewLesson) {
                    setPreviewLesson(firstPreviewLesson);
                  } else {
                    handleActionCta();
                  }
                }}
                accessibilityLabel="Xem giới thiệu"
                style={styles.heroPlayBtn}
              >
                <AppIcon name="play" size={22} color={COLORS.white} />
              </Pressable>
            </View>
          </CourseThumb>
        </View>

        {/* Course Header */}
        <View style={styles.headerSection}>
          <Tag label={course.badgeLabel || course.categoryLabel} variant="red" />
          <Text style={styles.courseTitle}>{course.title}</Text>

          <View style={styles.instrRow}>
            <Avatar
              initials={course.instructorInitials}
              avatarUrl={course.instructorAvatar}
              size="sm"
            />
            <Text style={styles.instrText}>
              Giảng viên: <Text style={styles.instrStrong}>{course.instructorName}</Text>
            </Text>
          </View>

          <View style={styles.ratingRow}>
            <AppIcon name="star" size={14} color={COLORS.gold500} />
            <Text style={styles.ratingScore}>{displayRating.toFixed(1)}</Text>
            <Text style={styles.ratingMeta}>
              ({displayReviewCount} đánh giá) · {course.studentCountLabel}
            </Text>
          </View>
        </View>

        {/* Tabs */}
        <UnderlineTabBar<DetailTab>
          tabs={[
            { key: 'overview', label: 'Tổng quan' },
            { key: 'content', label: `Nội dung (${course.totalLessonsCount})` },
            { key: 'reviews', label: `Đánh giá (${displayReviewCount})` },
          ]}
          activeKey={activeTab}
          onChange={setActiveTab}
        />

        {activeTab === 'overview' ? (
          <View>
            {course.goals.length > 0 ? (
              <View style={commonStyles.section}>
                <View style={commonStyles.sectionHeaderRow}>
                  <Text style={commonStyles.sectionTitle}>Bạn sẽ học được gì?</Text>
                </View>
                <View style={styles.goalsList}>
                  {course.goals.map((goal, idx) => (
                    <View key={`${idx}-${goal}`} style={styles.goalRow}>
                      <AppIcon name="check" size={17} color={COLORS.green600} />
                      <Text style={styles.goalText}>{goal}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={commonStyles.sectionCompactTop}>
              <View style={commonStyles.sectionHeaderRow}>
                <Text style={commonStyles.sectionTitle}>Chương trình học</Text>
              </View>
              {renderChapterList()}
            </View>

            {course.defaultQuizId ? (
              <View style={commonStyles.sectionCompactTop}>
                <View style={styles.quizCard}>
                  <View style={styles.quizCardIcon}>
                    <AppIcon name="quiz" size={21} color={COLORS.red500} />
                  </View>
                  <View style={styles.quizCardBody}>
                    <Text style={styles.quizCardTitle}>Quiz kiểm tra kiến thức</Text>
                    <Text style={styles.quizCardDesc}>
                      Đánh giá năng lực cho khoá {course.title}
                    </Text>
                  </View>
                  <AppButton
                    title="Làm quiz"
                    size="sm"
                    variant="primary"
                    onPress={() => {
                      if (!isAuthenticated) {
                        navigation.navigate('Auth', { initialTab: 'login' });
                        return;
                      }
                      navigation.navigate('Quiz', { quizId: course.defaultQuizId, courseId });
                    }}
                  />
                </View>
              </View>
            ) : null}

            <View style={commonStyles.sectionCompactTop}>
              <View style={commonStyles.legendNote}>
                <AppIcon name="info" size={16} color={COLORS.ink700} />
                <Text style={commonStyles.legendNoteText}>
                  Bài học mở khoá theo tiến độ — mỗi bài cần đạt tối thiểu 90% thời lượng xem hoặc hoàn thành bài trước khi chuyển tiếp.
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {activeTab === 'content' ? (
          <View style={commonStyles.section}>
            <Text style={styles.contentSummary}>
              {course.totalLessonsCount} bài học · {course.chapters.length} chương ·{' '}
              {course.totalDurationLabel}
            </Text>
            {renderChapterList()}
          </View>
        ) : null}

        {activeTab === 'reviews' ? (
          <View style={commonStyles.section}>
            <View style={styles.reviewSummaryRow}>
              <View style={styles.reviewScoreBox}>
                <Text style={styles.reviewBigScore}>{displayRating.toFixed(1)}</Text>
                <View style={styles.starsInline}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <AppIcon key={n} name="star" size={12} color={COLORS.gold500} />
                  ))}
                </View>
                <Text style={commonStyles.mutedText}>{displayReviewCount} đánh giá</Text>
              </View>

              <View style={styles.reviewBars}>
                {breakdownRows.map((row) => (
                  <View key={row.stars} style={styles.reviewBarRow}>
                    <Text style={styles.reviewBarNum}>{row.stars}</Text>
                    <View style={{ flex: 1 }}>
                      <ProgressBar percent={row.percent} color={COLORS.gold500} />
                    </View>
                    <Text style={styles.reviewBarPct}>{row.percent}%</Text>
                  </View>
                ))}
              </View>
            </View>

            {isEnrolled ? (
              <View style={[commonStyles.card, styles.reviewFormCard]}>
                <Text style={styles.reviewFormTitle}>
                  {myReview ? 'Chỉnh sửa đánh giá của bạn' : 'Viết đánh giá của bạn'}
                </Text>
                <View style={styles.starPickerRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable
                      key={star}
                      onPress={() => setSelectedStars(star)}
                      accessibilityLabel={`${star} sao`}
                      style={styles.starPickerBtn}
                    >
                      <AppIcon
                        name="star"
                        size={24}
                        color={star <= selectedStars ? COLORS.gold500 : COLORS.line200}
                      />
                    </Pressable>
                  ))}
                </View>
                <AppInput
                  multiline
                  placeholder="Bạn thấy khoá học này thế nào?"
                  value={reviewText}
                  onChangeText={setReviewText}
                />
                <AppButton
                  title={myReview ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}
                  variant="primary"
                  block
                  loading={submittingReview}
                  onPress={handleSubmitReview}
                />
                {myReview ? (
                  <AppButton
                    title="Xóa đánh giá"
                    variant="ghost"
                    block
                    style={{ marginTop: 8 }}
                    onPress={handleDeleteMyReview}
                  />
                ) : null}
              </View>
            ) : null}

            {reviews.length === 0 ? (
              <EmptyState
                icon="star"
                title="Chưa có đánh giá nào"
                description="Hãy là học viên đầu tiên chia sẻ cảm nhận về khoá học này."
              />
            ) : (
              reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewRow}>
                  <Avatar initials={rev.authorInitials} size="sm" />
                  <View style={commonStyles.flex1Min0}>
                    <View style={styles.reviewAuthorRow}>
                      <Text style={styles.reviewAuthorName}>{rev.authorName}</Text>
                      <AppIcon name="star" size={13} color={COLORS.gold500} />
                      <Text style={styles.ratingScore}>{rev.rating.toFixed(1)}</Text>
                    </View>
                    <Text style={styles.reviewComment}>{rev.comment}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Sticky Bottom Action Bar */}
      <View style={[commonStyles.actionBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View>
          <Text style={styles.actionPrice}>{isEnrolled ? 'Đã ghi danh' : course.priceLabel}</Text>
        </View>
        <AppButton
          title={
            isEnrolled
              ? 'Tiếp tục học'
              : course.priceType === 'free'
                ? 'Ghi danh miễn phí'
                : 'Ghi danh khoá học'
          }
          variant="primary"
          loading={enrolling}
          style={{ flex: 1 }}
          onPress={handleActionCta}
        />
      </View>

      <LessonPreviewSheet
        courseId={courseId}
        lesson={previewLesson}
        onClose={() => setPreviewLesson(null)}
        onLearnLesson={() => {
          const lessonId = previewLesson?.id;
          setPreviewLesson(null);
          navigation.navigate('Learning', {
            courseId: course.id,
            lessonId,
            preview: !isEnrolled,
          });
        }}
      />
    </View>
  );
};
