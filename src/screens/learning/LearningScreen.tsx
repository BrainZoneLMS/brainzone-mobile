import NetInfo from '@react-native-community/netinfo';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { communityApi } from '../../api/communityApi';
import { courseApi } from '../../api/courseApi';
import { enrollmentApi } from '../../api/enrollmentApi';
import { extractErrorMessage, formatDurationSeconds } from '../../api/mappers';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { AppInput } from '../../components/common/AppInput';
import { CourseThumb } from '../../components/common/CourseThumb';
import { EmptyState } from '../../components/common/EmptyState';
import { UnderlineTabBar } from '../../components/common/SegmentedTabs';
import { Avatar, ProgressBar, Tag } from '../../components/common/Tag';
import { TopBar } from '../../components/common/TopBar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList } from '../../navigation/types';
import { deviceStorage } from '../../storage/deviceStorage';
import { offlineQueueStorage } from '../../storage/offlineQueueStorage';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { QaThread } from '../../types/community';
import { CourseAnnouncement, CourseItem, LessonAttachment, LessonSummary } from '../../types/course';
import { CourseProgressDetail } from '../../types/enrollment';
import { styles } from './LearningScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'Learning'>;
type LearningTab = 'materials' | 'notes' | 'qa' | 'announcements';

function getYoutubeEmbedUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const match = rawUrl.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  if (!match?.[1]) return null;
  return `https://www.youtube-nocookie.com/embed/${match[1]}?playsinline=1&rel=0&modestbranding=1`;
}

export const LearningScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const courseId = route.params.courseId;
  const isPreviewMode = Boolean(route.params.preview) || !isAuthenticated;
  const currentUserId = user?.userId || user?.id;

  const [course, setCourse] = useState<CourseItem | null>(null);
  const [progressDetail, setProgressDetail] = useState<CourseProgressDetail | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | undefined>(route.params.lessonId);
  const [loadingCourse, setLoadingCourse] = useState(true);

  const [deviceId, setDeviceId] = useState<string>('');
  const [isOnline, setIsOnline] = useState(true);
  const [isAppActive, setIsAppActive] = useState(true);

  const [streamUrl, setStreamUrl] = useState<string | undefined>(undefined);
  const [attachments, setAttachments] = useState<LessonAttachment[]>([]);
  const [readingContent, setReadingContent] = useState<string | undefined>(undefined);
  const [lessonDescription, setLessonDescription] = useState<string | undefined>(undefined);
  const [sessionId, setSessionId] = useState<string>('');
  const [resumeSeconds, setResumeSeconds] = useState<number>(0);
  const [showResumeBanner, setShowResumeBanner] = useState(false);
  const [streamConflict, setStreamConflict] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const currentTimeRef = useRef(0);
  const durationRef = useRef(0);
  const completedSentRef = useRef<Set<string>>(new Set());

  const [activeTab, setActiveTab] = useState<LearningTab>('materials');
  const [notes, setNotes] = useState('');
  const [qaTitle, setQaTitle] = useState('');
  const [questionInput, setQuestionInput] = useState('');
  const [qaThreads, setQaThreads] = useState<QaThread[]>([]);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState('');
  const [announcements, setAnnouncements] = useState<CourseAnnouncement[]>([]);

  const youtubeEmbedUrl = useMemo(() => getYoutubeEmbedUrl(streamUrl), [streamUrl]);
  const nativeVideoSource = useMemo(
    () => (streamUrl && !youtubeEmbedUrl ? streamUrl : null),
    [streamUrl, youtubeEmbedUrl],
  );

  const player = useVideoPlayer(nativeVideoSource, (p) => {
    p.timeUpdateEventInterval = 1;
  });

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    durationRef.current = durationSeconds;
  }, [durationSeconds]);

  // Theo dõi deviceId + local notes
  useEffect(() => {
    deviceStorage.getOrCreateDeviceId().then(setDeviceId);
    offlineQueueStorage.getCourseNote(courseId).then((saved) => {
      if (saved) setNotes(saved);
    });
  }, [courseId]);

  // Theo dõi mạng & AppState để flush offline queue + dừng heartbeat khi nền
  const flushOfflineQueue = useCallback(async () => {
    if (!isAuthenticated || isPreviewMode || !deviceId) return;
    try {
      const batch = await offlineQueueStorage.getNextBatch();
      const courseBatch = batch.filter((i) => i.courseId === courseId);
      if (courseBatch.length === 0) return;
      const result = await enrollmentApi.syncOfflineProgress(courseId, deviceId, courseBatch);
      const syncedIds = result.syncedLessonIds ?? courseBatch.map((i) => i.lessonId);
      await offlineQueueStorage.removeSyncedLessons(syncedIds);
      showToast(`Đã đồng bộ ${syncedIds.length} mục tiến độ offline.`);
    } catch {
      // Giữ lại queue cho lần đồng bộ tiếp theo
    }
  }, [courseId, deviceId, isAuthenticated, isPreviewMode, showToast]);

  useEffect(() => {
    const netSub = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(online);
      if (online) {
        flushOfflineQueue();
      }
    });
    const appSub = AppState.addEventListener('change', (nextState) => {
      const active = nextState === 'active';
      setIsAppActive(active);
      if (!active) {
        setIsPlaying(false);
        try {
          player.pause();
        } catch {
          // Bỏ qua nếu player chưa mount
        }
        if (activeLessonId && isAuthenticated && !isPreviewMode) {
          offlineQueueStorage.enqueueProgress({
            lessonId: activeLessonId,
            courseId,
            lastPositionSeconds: Math.floor(currentTimeRef.current),
            durationSeconds: Math.floor(durationRef.current),
            isCompleted:
              durationRef.current > 0 && currentTimeRef.current >= durationRef.current * 0.9,
            clientTimestamp: new Date().toISOString(),
          });
        }
      } else {
        flushOfflineQueue();
      }
    });
    return () => {
      netSub();
      appSub.remove();
    };
  }, [activeLessonId, courseId, flushOfflineQueue, isAuthenticated, isPreviewMode, player]);

  // Nạp khóa học + tiến độ + announcements
  useEffect(() => {
    let active = true;
    setLoadingCourse(true);

    (async () => {
      try {
        const [courseData, progData, annList] = await Promise.all([
          courseApi.getCourseById(courseId),
          isAuthenticated && !isPreviewMode
            ? enrollmentApi.getCourseProgress(courseId).catch(() => null)
            : Promise.resolve(null),
          communityApi.getCourseAnnouncements(courseId).catch(() => []),
        ]);
        if (!active) return;

        setCourse(courseData);
        if (progData) setProgressDetail(progData);
        setAnnouncements(annList);

        const allLessons = courseData.chapters.flatMap((ch) => ch.lessons);
        if (!activeLessonId) {
          const target =
            (progData?.lastAccessedLessonId &&
              allLessons.find((l) => l.id === progData.lastAccessedLessonId)) ||
            allLessons[0];
          if (target) setActiveLessonId(target.id);
        }
      } catch (err) {
        if (active) {
          Alert.alert('Lỗi tải khóa học', extractErrorMessage(err));
        }
      } finally {
        if (active) setLoadingCourse(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [courseId, isAuthenticated, isPreviewMode, activeLessonId]);

  const flatLessons = useMemo<LessonSummary[]>(
    () => (course ? course.chapters.flatMap((ch) => ch.lessons) : []),
    [course],
  );

  const currentLessonIndex = useMemo(
    () => flatLessons.findIndex((l) => l.id === activeLessonId),
    [flatLessons, activeLessonId],
  );

  const currentLesson =
    currentLessonIndex >= 0 ? flatLessons[currentLessonIndex] : flatLessons[0] ?? null;

  const completedSet = useMemo(
    () => new Set(progressDetail?.completedLessonIds ?? []),
    [progressDetail?.completedLessonIds],
  );
  const unlockedSet = useMemo(
    () => new Set(progressDetail?.unlockedLessonIds ?? []),
    [progressDetail?.unlockedLessonIds],
  );

  const isDone = Boolean(currentLesson && completedSet.has(currentLesson.id));

  const markLessonCompleted = useCallback(
    async (lessonId: string) => {
      if (!isAuthenticated || isPreviewMode) return;
      if (completedSentRef.current.has(lessonId)) return;
      completedSentRef.current.add(lessonId);

      try {
        const res = await enrollmentApi.completeLesson(lessonId);
        setProgressDetail((prev) => {
          if (!prev) return prev;
          const nextCompleted = Array.from(new Set([...prev.completedLessonIds, lessonId]));
          const nextUnlocked = res.nextUnlockedLessonId
            ? Array.from(new Set([...prev.unlockedLessonIds, res.nextUnlockedLessonId]))
            : prev.unlockedLessonIds;
          return {
            ...prev,
            progressPercent: res.courseProgressPercent ?? prev.progressPercent,
            completedLessonIds: nextCompleted,
            unlockedLessonIds: nextUnlocked,
          };
        });
        showToast(
          res.certificateUuid
            ? 'Chúc mừng! Bạn đã hoàn thành khóa học và nhận chứng chỉ!'
            : 'Đã hoàn thành bài học.',
        );
      } catch (err) {
        completedSentRef.current.delete(lessonId);
        await offlineQueueStorage.enqueueProgress({
          lessonId,
          courseId,
          lessonType: currentLesson?.type === 'reading' ? 'READING' : 'VIDEO',
          lastPositionSeconds: Math.floor(currentTimeRef.current),
          durationSeconds: Math.floor(durationRef.current),
          isCompleted: true,
          clientTimestamp: new Date().toISOString(),
        });
        showToast('Mất kết nối — tiến độ hoàn thành đã lưu vào hàng đợi đồng bộ.');
      }
    },
    [courseId, currentLesson?.type, isAuthenticated, isPreviewMode, showToast],
  );

  // Nạp playback-session + attachments + Q&A khi đổi bài học
  useEffect(() => {
    if (!currentLesson || !deviceId) return;
    let active = true;

    setStreamConflict(false);
    setSessionId('');
    setShowResumeBanner(false);
    setResumeSeconds(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setAttachments(currentLesson.attachments ?? []);
    setReadingContent(currentLesson.readingContent);
    setLessonDescription(currentLesson.description);
    setDurationSeconds(currentLesson.durationSeconds ?? 0);

    (async () => {
      // 1. Tải video / playback session
      let resolvedUrl = currentLesson.videoUrl;

      if (!isPreviewMode && isAuthenticated && currentLesson.type !== 'reading') {
        try {
          const session = await enrollmentApi.createPlaybackSession(currentLesson.id, deviceId);
          if (!active) return;
          setSessionId(session.sessionId);
          if (session.streamUrl) resolvedUrl = session.streamUrl;
          if (session.durationSeconds) setDurationSeconds(session.durationSeconds);
          if (session.lastPositionSeconds > 0) {
            setResumeSeconds(session.lastPositionSeconds);
            setShowResumeBanner(true);
          }
        } catch (err) {
          const status = (err as { response?: { status?: number } })?.response?.status;
          if (status === 409) {
            if (active) {
              setStreamConflict(true);
              setIsPlaying(false);
            }
            return;
          }
        }
      }

      if (!resolvedUrl && (isPreviewMode || currentLesson.isFreePreview)) {
        try {
          const prevRes = await courseApi.getPreviewLesson(courseId, currentLesson.id);
          if (!active) return;
          if (prevRes.streamUrl) resolvedUrl = prevRes.streamUrl;
          if (prevRes.readingContent) setReadingContent(prevRes.readingContent);
          if (prevRes.durationSeconds) setDurationSeconds(prevRes.durationSeconds);
        } catch {
          // Tiếp tục fallback
        }
      }

      try {
        const detail = await courseApi.getLessonDetailOrVideo(courseId, currentLesson.id);
        if (!active) return;
        if (!resolvedUrl && detail.streamUrl) resolvedUrl = detail.streamUrl;
        if (detail.attachments.length > 0) setAttachments(detail.attachments);
        if (detail.readingContent) setReadingContent(detail.readingContent);
        if (detail.description) setLessonDescription(detail.description);
        if (detail.durationSeconds && !durationRef.current) setDurationSeconds(detail.durationSeconds);
      } catch {
        // Bỏ qua nếu đã có thông tin từ courseDetail
      }

      if (active) {
        setStreamUrl(resolvedUrl);
      }
    })();

    // 2. Tải Q&A threads
    communityApi
      .getLessonQaThreads(currentLesson.id, { includeAnswers: true, currentUserId })
      .then((threads) => {
        if (active) setQaThreads(threads);
      })
      .catch(() => {
        if (active) setQaThreads([]);
      });

    return () => {
      active = false;
    };
  }, [currentLesson?.id, courseId, deviceId, isAuthenticated, isPreviewMode, currentUserId]);

  // Lắng nghe sự kiện từ expo-video player
  useEffect(() => {
    const playingSub = player.addListener('playingChange', (payload) => {
      setIsPlaying(payload.isPlaying);
    });
    const timeSub = player.addListener('timeUpdate', (payload) => {
      const pos = payload.currentTime ?? 0;
      const dur = player.duration || durationRef.current;
      setCurrentTime(pos);
      if (dur > 0 && dur !== durationRef.current) {
        setDurationSeconds(dur);
      }
      if (dur > 0 && pos >= dur * 0.9 && currentLesson && !completedSentRef.current.has(currentLesson.id)) {
        markLessonCompleted(currentLesson.id);
      }
    });
    return () => {
      playingSub.remove();
      timeSub.remove();
    };
  }, [player, currentLesson, markLessonCompleted]);

  // Heartbeat 10s khi đang phát ở foreground (bao gồm cả video YouTube WebView)
  useEffect(() => {
    if (
      !isOnline ||
      !isAppActive ||
      streamConflict ||
      (!isPlaying && !youtubeEmbedUrl) ||
      !currentLesson ||
      !sessionId ||
      !deviceId ||
      isPreviewMode ||
      !isAuthenticated
    ) {
      return;
    }

    const timer = setInterval(() => {
      const pos = Math.floor(currentTimeRef.current);
      const dur = Math.max(1, Math.floor(durationRef.current || 1));
      enrollmentApi
        .sendHeartbeat(currentLesson.id, {
          sessionId,
          deviceId,
          currentPositionSeconds: pos,
          durationSeconds: dur,
        })
        .catch(async (err) => {
          const status = (err as { response?: { status?: number } })?.response?.status;
          if (status === 409) {
            setIsPlaying(false);
            setStreamConflict(true);
            try {
              player.pause();
            } catch {
              // ignore
            }
            Alert.alert(
              'Phiên phát bị gián đoạn',
              'Tài khoản đang phát bài học này trên một thiết bị khác.',
            );
          } else {
            await offlineQueueStorage.enqueueProgress({
              lessonId: currentLesson.id,
              courseId,
              lessonType: 'VIDEO',
              lastPositionSeconds: pos,
              durationSeconds: dur,
              isCompleted: dur > 0 && pos >= dur * 0.9,
              clientTimestamp: new Date().toISOString(),
            });
          }
        });
    }, 10000);

    return () => clearInterval(timer);
  }, [
    isOnline,
    isAppActive,
    streamConflict,
    isPlaying,
    youtubeEmbedUrl,
    currentLesson,
    sessionId,
    deviceId,
    isPreviewMode,
    isAuthenticated,
    courseId,
    player,
  ]);

  const handleSaveNotes = async () => {
    await offlineQueueStorage.saveCourseNote(courseId, notes);
    showToast('Đã lưu ghi chú.');
  };

  const handleSendQuestion = async () => {
    if (!isAuthenticated) {
      navigation.navigate('Auth', { initialTab: 'login' });
      return;
    }
    if (!currentLesson) return;
    const content = questionInput.trim();
    if (!content) return;
    const title = qaTitle.trim() || content.slice(0, 60);

    try {
      const created = await communityApi.createQaThread(
        currentLesson.id,
        {
          courseId,
          title,
          content,
          videoTimestampSeconds: Math.floor(currentTimeRef.current),
        },
        currentUserId,
      );
      setQaThreads((prev) => [created, ...prev]);
      setQaTitle('');
      setQuestionInput('');
      showToast('Đã đăng câu hỏi thảo luận.');
    } catch (err) {
      Alert.alert('Không thể gửi câu hỏi', extractErrorMessage(err));
    }
  };

  const handleSendReply = async (threadId: string) => {
    const content = replyInput.trim();
    if (!content) return;
    try {
      const ans = await communityApi.createQaAnswer(threadId, { content });
      setQaThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, answers: [...t.answers, ans] } : t)),
      );
      setReplyInput('');
      setReplyTargetId(null);
      showToast('Đã gửi phản hồi.');
    } catch (err) {
      Alert.alert('Không thể trả lời', extractErrorMessage(err));
    }
  };

  const handleResolveThread = async (threadId: string) => {
    try {
      await communityApi.resolveQaThread(threadId, true);
      setQaThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, isResolved: true } : t)),
      );
      showToast('Đã đánh dấu câu hỏi đã được giải quyết.');
    } catch (err) {
      Alert.alert('Lỗi thao tác', extractErrorMessage(err));
    }
  };

  const goToLessonAt = (targetIdx: number) => {
    const target = flatLessons[targetIdx];
    if (!target) return;
    if (
      progressDetail?.isSequential &&
      !unlockedSet.has(target.id) &&
      !completedSet.has(target.id) &&
      !target.isFreePreview
    ) {
      showToast('Cần hoàn thành bài hiện tại (≥ 90%) để mở khoá bài tiếp theo.');
      return;
    }
    setActiveLessonId(target.id);
  };

  const prevLesson = currentLessonIndex > 0 ? flatLessons[currentLessonIndex - 1] : null;
  const nextLesson =
    currentLessonIndex >= 0 && currentLessonIndex + 1 < flatLessons.length
      ? flatLessons[currentLessonIndex + 1]
      : null;

  const progressPercent =
    durationSeconds > 0 ? Math.min(100, Math.round((currentTime / durationSeconds) * 100)) : 0;

  if (loadingCourse) {
    return (
      <View style={commonStyles.screen}>
        <TopBar
          title="Phòng học"
          leftIcon="back"
          leftAccessibilityLabel="Quay lại"
          onLeftPress={() => navigation.goBack()}
        />
        <ActivityIndicator color={COLORS.red500} style={{ marginTop: 48 }} />
      </View>
    );
  }

  if (!course || !currentLesson) {
    return (
      <View style={commonStyles.screen}>
        <TopBar
          title="Phòng học"
          leftIcon="back"
          leftAccessibilityLabel="Quay lại"
          onLeftPress={() => navigation.goBack()}
        />
        <EmptyState
          icon="courses"
          title="Chưa có nội dung bài học"
          description="Khoá học này chưa có bài giảng khả dụng."
        />
      </View>
    );
  }

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title={course.title}
        subtitle={`Giảng viên: ${course.instructorName}`}
        leftIcon="back"
        leftAccessibilityLabel="Quay lại khóa học"
        onLeftPress={() => navigation.goBack()}
        rightElement={
          <Pressable
            onPress={() => markLessonCompleted(currentLesson.id)}
            accessibilityLabel="Đánh dấu đã học"
            style={[styles.markDoneBtn, isDone && styles.markDoneBtnActive]}
          >
            <AppIcon
              name={isDone ? 'checkCircle' : 'courses'}
              size={19}
              color={isDone ? COLORS.green600 : COLORS.ink900}
            />
          </Pressable>
        }
      />

      {!isOnline ? (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>
            Đang ngoại tuyến — tiến độ học sẽ tự đồng bộ khi có mạng lại.
          </Text>
        </View>
      ) : null}

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Video / Reading Stage */}
        <View style={styles.videoStage}>
          {streamConflict ? (
            <View style={styles.readingBox}>
              <EmptyState
                icon="lock"
                title="Đang phát trên thiết bị khác"
                description="Mỗi tài khoản chỉ được xem video trên 1 thiết bị tại một thời điểm (409 Conflict)."
              />
            </View>
          ) : currentLesson.type === 'reading' ? (
            <View style={styles.readingBox}>
              <Text style={styles.readingContentText}>
                {readingContent || lessonDescription || 'Nội dung bài đọc đang được cập nhật.'}
              </Text>
            </View>
          ) : youtubeEmbedUrl ? (
            <WebView
              source={{
                uri: youtubeEmbedUrl,
                headers: {
                  Referer: 'https://com.brainzone.lms',
                },
              }}
              style={styles.videoPlayer}
              allowsFullscreenVideo
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              domStorageEnabled
              javaScriptEnabled
              originWhitelist={['*']}
            />
          ) : nativeVideoSource ? (
            <VideoView
              player={player}
              style={styles.videoPlayer}
              nativeControls
              contentFit="contain"
              allowsFullscreen
            />
          ) : (
            <CourseThumb
              topic={course.topic}
              imageUrl={course.thumbnailUrl}
              width="100%"
              height={220}
              borderRadius={0}
            >
              <View style={styles.videoMetaRow}>
                <Text style={styles.videoTimeText}>
                  {formatDurationSeconds(currentTime)} /{' '}
                  {durationSeconds > 0
                    ? formatDurationSeconds(durationSeconds)
                    : currentLesson.durationLabel}
                </Text>
              </View>
              <View style={styles.videoProgressWrap}>
                <ProgressBar
                  percent={progressPercent}
                  height={4}
                  trackColor="rgba(255,255,255,0.25)"
                />
              </View>
            </CourseThumb>
          )}
        </View>

        {showResumeBanner && resumeSeconds > 0 ? (
          <View style={styles.resumeBanner}>
            <Text style={styles.resumeText}>
              Bạn đã dừng ở mốc {formatDurationSeconds(resumeSeconds)}
            </Text>
            <AppButton
              title="Tiếp tục từ đây"
              size="sm"
              variant="primary"
              onPress={() => {
                try {
                  player.currentTime = resumeSeconds;
                  player.play();
                } catch {
                  // ignore
                }
                setShowResumeBanner(false);
              }}
            />
          </View>
        ) : null}

        {/* Lesson Title */}
        <View style={styles.lessonHeader}>
          <Text style={styles.lessonTitle}>{currentLesson.title}</Text>
          <Tag
            label={`Bài ${currentLessonIndex + 1}/${flatLessons.length}`}
            variant="red"
          />
        </View>

        <UnderlineTabBar<LearningTab>
          tabs={[
            { key: 'materials', label: 'Tài liệu' },
            { key: 'notes', label: 'Ghi chú' },
            { key: 'qa', label: 'Hỏi đáp' },
            { key: 'announcements', label: 'Thông báo' },
          ]}
          activeKey={activeTab}
          onChange={setActiveTab}
        />

        {activeTab === 'materials' ? (
          <View style={commonStyles.section}>
            <View style={commonStyles.sectionHeaderRow}>
              <Text style={commonStyles.sectionTitle}>Mô tả & Tài liệu đi kèm</Text>
            </View>
            <Text style={commonStyles.mutedText}>
              {lessonDescription || 'Theo dõi bài giảng và hoàn thành đủ thời lượng để mở bài tiếp theo.'}
            </Text>
            {attachments.length === 0 ? (
              <Text style={[commonStyles.mutedText, { marginTop: 12 }]}>
                Bài học này chưa có tệp đính kèm.
              </Text>
            ) : (
              attachments.map((att) => (
                <View key={att.id} style={styles.fileCard}>
                  <View style={styles.fileIcon}>
                    <AppIcon name="file" size={18} color={COLORS.red500} />
                  </View>
                  <View style={commonStyles.flex1Min0}>
                    <Text style={styles.fileName} numberOfLines={1}>
                      {att.fileName}
                    </Text>
                    <Text style={styles.fileMeta}>{att.fileSizeLabel || 'Tệp tài liệu'}</Text>
                  </View>
                  <AppButton
                    title="Mở"
                    size="sm"
                    variant="outline"
                    onPress={() => {
                      if (att.downloadUrl) {
                        Linking.openURL(att.downloadUrl);
                      } else {
                        showToast('Không có đường dẫn tải tệp.');
                      }
                    }}
                  />
                </View>
              ))
            )}
          </View>
        ) : null}

        {activeTab === 'notes' ? (
          <View style={commonStyles.section}>
            <View style={commonStyles.sectionHeaderRow}>
              <Text style={commonStyles.sectionTitle}>Ghi chú của bạn</Text>
            </View>
            <Text style={[commonStyles.mutedText, { marginBottom: 10 }]}>
              Hỗ trợ Markdown — ghi chú được lưu riêng cho khoá học này trên thiết bị.
            </Text>
            <AppInput
              multiline
              placeholder={`Ví dụ: ## ${currentLesson.title}`}
              value={notes}
              onChangeText={setNotes}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <AppButton
                title={`+ Mốc ${formatDurationSeconds(currentTime)}`}
                variant="outlineInk"
                onPress={() =>
                  setNotes((prev) =>
                    `${prev ? `${prev}\n` : ''}[${formatDurationSeconds(currentTime)}] `,
                  )
                }
              />
              <AppButton title="Lưu ghi chú" variant="primary" onPress={handleSaveNotes} style={{ flex: 1 }} />
            </View>
          </View>
        ) : null}

        {activeTab === 'qa' ? (
          <View>
            <View style={[commonStyles.section, { paddingBottom: 8 }]}>
              {qaThreads.length === 0 ? (
                <EmptyState
                  icon="quiz"
                  title="Chưa có câu hỏi thảo luận"
                  description="Hãy đặt câu hỏi đầu tiên cho bài học này."
                />
              ) : (
                qaThreads.map((thread) => (
                  <View key={thread.id} style={styles.qaItem}>
                    <View style={styles.qaHead}>
                      <Avatar initials={thread.authorInitials} size="xs" />
                      <Text style={styles.qaAuthor}>{thread.authorName}</Text>
                      {thread.videoTimestampLabel ? (
                        <Pressable
                          onPress={() => {
                            if (thread.videoTimestampSeconds != null) {
                              try {
                                player.currentTime = thread.videoTimestampSeconds;
                              } catch {
                                // ignore
                              }
                            }
                          }}
                          style={styles.qaTimestampBadge}
                        >
                          <Text style={styles.qaTimestampText}>{thread.videoTimestampLabel}</Text>
                        </Pressable>
                      ) : null}
                      <Text style={styles.qaTimeAgo}>· {thread.timeAgoLabel}</Text>
                      {thread.isResolved ? <Tag label="Đã giải quyết" variant="green" /> : null}
                    </View>
                    <Text style={styles.qaBodyText}>{thread.question}</Text>

                    {thread.answers.map((ans) => (
                      <View key={ans.id} style={styles.qaReplyBox}>
                        <View style={[styles.qaHead, { marginBottom: 4 }]}>
                          <Avatar initials={ans.authorInitials} size="xs" />
                          <Text style={styles.qaAuthor}>{ans.authorName}</Text>
                          <Text style={styles.qaTimeAgo}>
                            {ans.roleLabel} · {ans.timeAgoLabel}
                          </Text>
                        </View>
                        <Text style={styles.qaReplyText}>{ans.content}</Text>
                      </View>
                    ))}

                    <View style={styles.qaActionsRow}>
                      <Pressable onPress={() => setReplyTargetId(thread.id)}>
                        <Text style={styles.qaActionLink}>Trả lời</Text>
                      </Pressable>
                      {thread.isMine && !thread.isResolved ? (
                        <Pressable onPress={() => handleResolveThread(thread.id)}>
                          <Text style={styles.qaActionLink}>Đánh dấu đã giải quyết</Text>
                        </Pressable>
                      ) : null}
                    </View>

                    {replyTargetId === thread.id ? (
                      <View style={[styles.qaComposeBar, { borderTopWidth: 0, paddingHorizontal: 0 }]}>
                        <View style={{ flex: 1 }}>
                          <AppInput
                            placeholder="Nhập câu trả lời..."
                            value={replyInput}
                            onChangeText={setReplyInput}
                            containerStyle={{ marginBottom: 0 }}
                          />
                        </View>
                        <AppButton
                          title="Gửi"
                          size="sm"
                          variant="primary"
                          onPress={() => handleSendReply(thread.id)}
                        />
                      </View>
                    ) : null}
                  </View>
                ))
              )}
            </View>

            <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
              <AppInput
                placeholder="Tiêu đề câu hỏi (tuỳ chọn)"
                value={qaTitle}
                onChangeText={setQaTitle}
              />
            </View>
            <View style={styles.qaComposeBar}>
              <View style={{ flex: 1 }}>
                <AppInput
                  placeholder={`Đặt câu hỏi tại ${formatDurationSeconds(currentTime)}...`}
                  value={questionInput}
                  onChangeText={setQuestionInput}
                  containerStyle={{ marginBottom: 0 }}
                />
              </View>
              <Pressable
                onPress={handleSendQuestion}
                accessibilityLabel="Gửi"
                style={styles.sendBtn}
              >
                <AppIcon name="send" size={17} color={COLORS.white} />
              </Pressable>
            </View>
          </View>
        ) : null}

        {activeTab === 'announcements' ? (
          <View style={commonStyles.section}>
            {announcements.length === 0 ? (
              <EmptyState
                icon="bell"
                title="Chưa có thông báo khoá học"
                description="Các thông báo mới từ giảng viên sẽ hiển thị tại đây."
              />
            ) : (
              announcements.map((ann) => (
                <View key={ann.id} style={[commonStyles.card, commonStyles.cardPad, { marginBottom: 10 }]}>
                  <Text style={styles.qaAuthor}>{ann.title}</Text>
                  <Text style={[commonStyles.mutedText, { marginTop: 4 }]}>{ann.content}</Text>
                </View>
              ))
            )}
          </View>
        ) : null}
      </ScrollView>

      <View style={[commonStyles.actionBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <AppButton
          title="Bài trước"
          variant="outlineInk"
          disabled={!prevLesson}
          onPress={() => goToLessonAt(currentLessonIndex - 1)}
        />
        <View style={styles.nextLessonWrap}>
          <Text style={styles.nextLessonText} numberOfLines={2}>
            {nextLesson ? `Tiếp: ${nextLesson.title}` : 'Bài cuối cùng'}
          </Text>
        </View>
        <AppButton
          title={nextLesson ? 'Bài tiếp' : 'Hoàn tất'}
          variant="primary"
          onPress={async () => {
            await markLessonCompleted(currentLesson.id);
            if (nextLesson) {
              goToLessonAt(currentLessonIndex + 1);
            } else {
              navigation.navigate('StudentTabs', { screen: 'DashboardTab' });
            }
          }}
        />
      </View>
    </View>
  );
};
