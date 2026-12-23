import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import { assessmentApi, QuizAnswerSubmission } from '../../api/assessmentApi';
import { courseApi } from '../../api/courseApi';
import { extractErrorMessage } from '../../api/mappers';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { EmptyState } from '../../components/common/EmptyState';
import { ProgressBar, Tag } from '../../components/common/Tag';
import { TopBar } from '../../components/common/TopBar';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import {
  QuizAttemptHistoryItem,
  QuizOverview,
  QuizQuestion,
  QuizSubmitResult,
} from '../../types/quiz';
import { styles } from './QuizScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'Quiz'>;
type QuizStage = 'overview' | 'taking' | 'result';

export const QuizScreen: React.FC<Props> = ({ navigation, route }) => {
  const { showToast } = useToast();
  const paramQuizId = route.params?.quizId;
  const paramCourseId = route.params?.courseId;
  const paramChapterId = route.params?.chapterId;

  const [resolvedQuizId, setResolvedQuizId] = useState<string | undefined>(paramQuizId);
  const [overview, setOverview] = useState<QuizOverview | null>(null);
  const [history, setHistory] = useState<QuizAttemptHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [stage, setStage] = useState<QuizStage>('overview');
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [attemptId, setAttemptId] = useState<string>('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);

  const autoSubmitTriggeredRef = useRef(false);

  // Phân giải quizId nếu chỉ truyền chapterId hoặc courseId
  useEffect(() => {
    if (paramQuizId) {
      setResolvedQuizId(paramQuizId);
      return;
    }
    let active = true;
    (async () => {
      try {
        if (paramChapterId) {
          const list = await courseApi.getChapterQuizzes(paramChapterId);
          if (active && list[0]?.id) {
            setResolvedQuizId(list[0].id);
            return;
          }
        }
        if (paramCourseId) {
          const course = await courseApi.getCourseById(paramCourseId);
          for (const ch of course.chapters) {
            const list = ch.quizzes?.length
              ? ch.quizzes
              : await courseApi.getChapterQuizzes(ch.id).catch(() => []);
            if (active && list[0]?.id) {
              setResolvedQuizId(list[0].id);
              return;
            }
          }
        }
        if (active) {
          setErrorMsg('Không tìm thấy bài quiz phù hợp.');
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(extractErrorMessage(err));
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [paramQuizId, paramChapterId, paramCourseId]);

  const loadOverviewAndHistory = useCallback(async (quizId: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const ov = await assessmentApi.getQuizOverview(quizId);
      setOverview(ov);
      setSecondsLeft(ov.durationMinutes * 60);
      const hist = await assessmentApi.getQuizAttempts(quizId, ov.title).catch(() => null);
      if (hist) setHistory(hist.attempts);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Không thể tải thông tin bài kiểm tra.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (resolvedQuizId) {
      loadOverviewAndHistory(resolvedQuizId);
    }
  }, [resolvedQuizId, loadOverviewAndHistory]);

  const buildAnswersPayload = useCallback((): QuizAnswerSubmission[] => {
    return questions.map((q) => ({
      questionId: q.id,
      selectedAnswerIds: selectedMap[q.id] ?? [],
    }));
  }, [questions, selectedMap]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (!attemptId || submitting) return;
      setSubmitting(true);
      try {
        const answersPayload = buildAnswersPayload();
        let res = isAuto
          ? await assessmentApi.autoSubmitQuiz(attemptId, answersPayload)
          : await assessmentApi.submitQuiz(attemptId, answersPayload);

        if (isAuto && (!res.reviewDetails || res.reviewDetails.length === 0)) {
          const detail = await assessmentApi.getAttemptDetail(attemptId).catch(() => null);
          if (detail) res = detail;
        }
        if (resolvedQuizId) {
          await loadOverviewAndHistory(resolvedQuizId).catch(() => {});
        }
        setResult(res);
        setStage('result');
      } catch (err) {
        Alert.alert('Lỗi nộp bài', extractErrorMessage(err));
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, submitting, buildAnswersPayload, resolvedQuizId, loadOverviewAndHistory],
  );

  const handleSubmitRef = useRef(handleSubmit);
  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  }, [handleSubmit]);

  // Timer đếm ngược khi đang làm bài
  useEffect(() => {
    if (stage !== 'taking') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (!autoSubmitTriggeredRef.current) {
            autoSubmitTriggeredRef.current = true;
            handleSubmitRef.current(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  // Chặn nút Back Android khi đang thi
  useEffect(() => {
    if (stage !== 'taking') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      Alert.alert('Đang làm bài kiểm tra', 'Bạn có chắc muốn thoát khi chưa nộp bài?', [
        { text: 'Tiếp tục làm', style: 'cancel' },
        { text: 'Thoát', style: 'destructive', onPress: () => navigation.goBack() },
      ]);
      return true;
    });
    return () => sub.remove();
  }, [stage, navigation]);

  const handleStartExam = async () => {
    if (!resolvedQuizId) return;
    setStarting(true);
    try {
      const startRes = await assessmentApi.startQuiz(resolvedQuizId);
      if (!startRes.questions || startRes.questions.length === 0) {
        Alert.alert('Chưa có câu hỏi', 'Bài thi này chưa có câu hỏi trong ngân hàng đề.');
        return;
      }
      autoSubmitTriggeredRef.current = false;
      setAttemptId(startRes.attemptId);
      setQuestions(startRes.questions);
      setSelectedMap({});
      setCurrentIndex(0);
      setSecondsLeft(startRes.remainingSeconds ?? startRes.durationMinutes * 60);
      setResult(null);
      setStage('taking');
    } catch (err) {
      Alert.alert('Không thể bắt đầu', extractErrorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  const handleSelectOption = (question: QuizQuestion, answerId: string) => {
    const isMultiple = question.type === 'MULTIPLE_CHOICE';
    const prevList = selectedMap[question.id] ?? [];
    const nextList = isMultiple
      ? prevList.includes(answerId)
        ? prevList.filter((id) => id !== answerId)
        : [...prevList, answerId]
      : [answerId];

    setSelectedMap((prev) => ({ ...prev, [question.id]: nextList }));

    if (attemptId) {
      assessmentApi.saveDraftAnswer(attemptId, question.id, nextList).catch(() => {});
    }
  };

  const handleBackPress = () => {
    if (stage === 'taking') {
      Alert.alert('Đang làm bài kiểm tra', 'Bạn có chắc muốn thoát khi chưa nộp bài?', [
        { text: 'Tiếp tục làm', style: 'cancel' },
        { text: 'Thoát', style: 'destructive', onPress: () => navigation.goBack() },
      ]);
      return;
    }
    navigation.goBack();
  };

  const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60,
  ).padStart(2, '0')}`;

  const currentQuestion = questions[currentIndex];
  const progressPct = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;

  const reviewByQuestionId = useMemo(() => {
    const map: Record<string, QuizSubmitResult['reviewDetails'][number]> = {};
    result?.reviewDetails?.forEach((r) => {
      map[r.questionId] = r;
    });
    return map;
  }, [result]);

  if (loading && stage === 'overview') {
    return (
      <View style={commonStyles.screen}>
        <TopBar
          title="Phòng quiz"
          leftIcon="back"
          leftAccessibilityLabel="Quay lại"
          onLeftPress={() => navigation.goBack()}
        />
        <ActivityIndicator color={COLORS.red500} style={{ marginTop: 48 }} />
      </View>
    );
  }

  if (errorMsg || !overview) {
    return (
      <View style={commonStyles.screen}>
        <TopBar
          title="Phòng quiz"
          leftIcon="back"
          leftAccessibilityLabel="Quay lại"
          onLeftPress={() => navigation.goBack()}
        />
        <EmptyState
          icon="quiz"
          title="Không tải được bài quiz"
          description={errorMsg || 'Vui lòng thử lại sau.'}
        />
      </View>
    );
  }

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title={overview.title}
        leftIcon="back"
        leftAccessibilityLabel="Quay lại danh sách quiz"
        onLeftPress={handleBackPress}
        rightElement={
          stage === 'taking' ? (
            <View style={styles.timerBadge}>
              <Text style={styles.timerText}>{formattedTime}</Text>
            </View>
          ) : undefined
        }
      />

      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {stage === 'overview' ? (
          <View style={commonStyles.section}>
            <View style={[commonStyles.card, styles.overviewCard]}>
              <Tag label={overview.hasPassed ? 'Đã đạt' : 'Chưa đạt'} variant={overview.hasPassed ? 'green' : 'red'} />
              <Text style={styles.questionTitle}>{overview.title}</Text>
              {overview.description ? (
                <Text style={commonStyles.mutedText}>{overview.description}</Text>
              ) : null}

              <View style={styles.overviewMetaRow}>
                <Text style={styles.overviewMetaLabel}>Số câu hỏi</Text>
                <Text style={styles.overviewMetaValue}>{overview.totalQuestions} câu</Text>
              </View>
              <View style={styles.overviewMetaRow}>
                <Text style={styles.overviewMetaLabel}>Thời gian làm bài</Text>
                <Text style={styles.overviewMetaValue}>{overview.durationMinutes} phút</Text>
              </View>
              <View style={styles.overviewMetaRow}>
                <Text style={styles.overviewMetaLabel}>Điểm đạt yêu cầu</Text>
                <Text style={styles.overviewMetaValue}>{overview.passingScorePercent}%</Text>
              </View>
              <View style={styles.overviewMetaRow}>
                <Text style={styles.overviewMetaLabel}>Lượt thi còn lại</Text>
                <Text style={styles.overviewMetaValue}>
                  {overview.remainingRetakes}/{overview.maxRetakes}
                </Text>
              </View>
              <View style={[styles.overviewMetaRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.overviewMetaLabel}>Điểm cao nhất</Text>
                <Text style={styles.overviewMetaValue}>{overview.bestScore}%</Text>
              </View>

              <AppButton
                title={overview.activeAttemptId ? 'Tiếp tục làm bài' : 'Bắt đầu làm bài'}
                variant="primary"
                block
                loading={starting}
                disabled={
                  (!overview.canStart || overview.remainingRetakes <= 0) &&
                  !overview.activeAttemptId
                }
                onPress={handleStartExam}
              />
            </View>

            {history.length > 0 ? (
              <View style={{ marginTop: 18 }}>
                <Text style={[commonStyles.sectionTitle, { marginBottom: 8 }]}>
                  Lịch sử các lần thi
                </Text>
                {history.map((att) => (
                  <Pressable
                    key={att.id}
                    onPress={async () => {
                      try {
                        const detail = await assessmentApi.getAttemptDetail(att.attemptId);
                        setResult(detail);
                        setStage('result');
                      } catch {
                        showToast('Không thể mở chi tiết lượt thi này.');
                      }
                    }}
                    style={[commonStyles.card, commonStyles.cardPad, { marginBottom: 8 }]}
                  >
                    <View style={styles.overviewMetaRow}>
                      <Text style={styles.overviewMetaValue}>
                        {att.attemptLabel} · {att.dateLabel}
                      </Text>
                      <Text
                        style={[
                          styles.overviewMetaValue,
                          { color: att.passed ? COLORS.green600 : COLORS.red500 },
                        ]}
                      >
                        {att.scorePercent}% ({att.passed ? 'Đạt' : 'Chưa đạt'})
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {stage === 'taking' && currentQuestion ? (
          <>
            <View style={styles.progressSection}>
              <ProgressBar percent={progressPct} />
              <View style={styles.progressMeta}>
                <Text style={styles.progressMetaText}>
                  {currentQuestion.type === 'MULTIPLE_CHOICE'
                    ? 'Chọn nhiều đáp án'
                    : currentQuestion.type === 'TRUE_FALSE'
                      ? 'Đúng / Sai'
                      : 'Chọn 1 đáp án'}
                </Text>
                <Text style={styles.progressMetaText}>
                  {currentIndex + 1}/{questions.length} câu
                </Text>
              </View>
            </View>

            <View style={commonStyles.sectionCompactTop}>
              <View style={[commonStyles.card, styles.questionCard]}>
                <Text style={styles.questionNumber}>Câu {currentIndex + 1}</Text>
                <Text style={styles.questionTitle}>{currentQuestion.question}</Text>

                <View style={styles.optionsList}>
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = (selectedMap[currentQuestion.id] ?? []).includes(
                      opt.answerId,
                    );
                    const letter = String.fromCharCode(65 + idx);
                    return (
                      <Pressable
                        key={opt.answerId}
                        onPress={() => handleSelectOption(currentQuestion, opt.answerId)}
                        style={[styles.optionBtn, isSelected && styles.optionBtnSelected]}
                      >
                        <View
                          style={[
                            styles.optionLetter,
                            isSelected && styles.optionLetterSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.optionLetterText,
                              isSelected && styles.optionLetterTextSelected,
                            ]}
                          >
                            {letter}
                          </Text>
                        </View>
                        <Text style={styles.optionText}>{opt.answerText}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={commonStyles.sectionCompactTop}>
              <View style={styles.bottomBtns}>
                <AppButton
                  title="← Câu trước"
                  variant="outlineInk"
                  disabled={currentIndex === 0}
                  style={{ flex: 1 }}
                  onPress={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                />
                <AppButton
                  title={
                    currentIndex === questions.length - 1
                      ? 'Nộp bài'
                      : 'Câu tiếp theo →'
                  }
                  variant="primary"
                  loading={submitting && currentIndex === questions.length - 1}
                  style={{ flex: 1 }}
                  onPress={() => {
                    if (currentIndex < questions.length - 1) {
                      setCurrentIndex((prev) => prev + 1);
                    } else {
                      handleSubmit(false);
                    }
                  }}
                />
              </View>

              <AppButton
                title="Nộp bài ngay"
                variant="outline"
                block
                loading={submitting}
                style={styles.submitBtn}
                onPress={() =>
                  Alert.alert('Xác nhận nộp bài', 'Bạn chắc chắn muốn nộp bài ngay bây giờ?', [
                    { text: 'Hủy', style: 'cancel' },
                    { text: 'Nộp bài', onPress: () => handleSubmit(false) },
                  ])
                }
              />
            </View>
          </>
        ) : null}

        {stage === 'result' && result ? (
          <View style={commonStyles.section}>
            <View style={[commonStyles.card, styles.resultCard]}>
              <View style={styles.resultIcon}>
                <AppIcon
                  name={result.passed ? 'check' : 'close'}
                  size={26}
                  color={result.passed ? COLORS.green600 : COLORS.red500}
                />
              </View>
              <Text style={styles.resultTitle}>
                {result.passed ? 'Chúc mừng! Bạn đã đạt' : 'Chưa đạt yêu cầu'}
              </Text>
              <Text style={styles.resultScore}>{Math.round(result.scorePercent)}%</Text>
              <Text style={styles.resultMsg}>
                Điểm số: {result.totalScore}/{result.maxScore} · Yêu cầu: {result.passingScorePercent}%
              </Text>
              <AppButton
                title="Về trang cá nhân"
                variant="primary"
                block
                onPress={() =>
                  navigation.navigate('StudentTabs', { screen: 'DashboardTab' })
                }
              />
              {overview.canStart && overview.remainingRetakes > 0 ? (
                <AppButton
                  title="Làm lại Quiz"
                  variant="ghost"
                  block
                  style={styles.retryBtn}
                  onPress={handleStartExam}
                />
              ) : null}
            </View>

            {result.reviewDetails.length > 0 ? (
              <View style={{ marginTop: 18 }}>
                <Text style={commonStyles.sectionTitle}>Chi tiết đáp án & giải thích</Text>
                {result.reviewDetails.map((rev, idx) => (
                  <View key={rev.questionId || idx} style={[commonStyles.card, styles.reviewCard]}>
                    <Tag
                      label={rev.isCorrect ? 'Chính xác' : 'Chưa đúng'}
                      variant={rev.isCorrect ? 'green' : 'red'}
                    />
                    <Text style={styles.overviewMetaValue}>
                      Câu {idx + 1}: {rev.questionText || questions.find((q) => q.id === rev.questionId)?.question}
                    </Text>
                    {rev.explanation ? (
                      <Text style={styles.explanationText}>{rev.explanation}</Text>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : (
              questions.map((q, idx) => {
                const rev = reviewByQuestionId[q.id];
                if (!rev) return null;
                return (
                  <View key={q.id} style={[commonStyles.card, styles.reviewCard]}>
                    <Tag
                      label={rev.isCorrect ? 'Chính xác' : 'Chưa đúng'}
                      variant={rev.isCorrect ? 'green' : 'red'}
                    />
                    <Text style={styles.overviewMetaValue}>
                      Câu {idx + 1}: {q.question}
                    </Text>
                    {rev.explanation ? (
                      <Text style={styles.explanationText}>{rev.explanation}</Text>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};
