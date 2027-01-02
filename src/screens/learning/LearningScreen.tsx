import NetInfo from '@react-native-community/netinfo';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useVideoPlayer, VideoSource, VideoView } from 'expo-video';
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
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { communityApi } from '../../api/communityApi';
import { courseApi } from '../../api/courseApi';
import { enrollmentApi } from '../../api/enrollmentApi';
import { extractErrorMessage, formatDurationSeconds } from '../../api/mappers';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { AppInput } from '../../components/common/AppInput';
import { EmptyState } from '../../components/common/EmptyState';
import { UnderlineTabBar } from '../../components/common/SegmentedTabs';
import { Avatar, Tag } from '../../components/common/Tag';
import { TopBar } from '../../components/common/TopBar';
import { ENV } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList } from '../../navigation/types';
import { deviceStorage } from '../../storage/deviceStorage';
import { offlineQueueStorage } from '../../storage/offlineQueueStorage';
import { tokenStorage } from '../../storage/tokenStorage';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { QaThread } from '../../types/community';
import { CourseAnnouncement, CourseItem, LessonAttachment, LessonSummary } from '../../types/course';
import { CourseProgressDetail } from '../../types/enrollment';
import { styles } from './LearningScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'Learning'>;
type LearningTab = 'materials' | 'notes' | 'qa' | 'announcements';

function extractYoutubeVideoId(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const match = rawUrl.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  return match?.[1] ?? null;
}

const YOUTUBE_EMBED_ORIGIN = 'https://com.brainzone.lms';

function buildYoutubeEmbedHtml(videoId: string): string {
  const origin = YOUTUBE_EMBED_ORIGIN;
  const embedSrc = `https://www.youtube.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(origin)}`;
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
    iframe { width: 100%; height: 100%; border: 0; display: block; }
  </style>
</head>
<body>
  <iframe
    id="yt-iframe"
    src="${embedSrc}"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
    allowfullscreen
    referrerpolicy="strict-origin-when-cross-origin"
  ></iframe>
  <script>
    (function() {
      var ytPlayer = null;
      var tickTimer = null;
      function post(data) {
        try {
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(JSON.stringify(data));
          }
        } catch (e) {}
      }
      function stopTicker() {
        if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
      }
      function startTicker() {
        stopTicker();
        tickTimer = setInterval(function() {
          if (!ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') return;
          post({
            type: 'yt_time',
            currentTime: ytPlayer.getCurrentTime() || 0,
            duration: (typeof ytPlayer.getDuration === 'function' ? ytPlayer.getDuration() : 0) || 0
          });
        }, 1000);
      }
      window.__bzSeekTo = function(sec) {
        try {
          if (ytPlayer && typeof ytPlayer.seekTo === 'function') {
            ytPlayer.seekTo(sec, true);
            if (typeof ytPlayer.playVideo === 'function') ytPlayer.playVideo();
          }
        } catch (e) {}
      };
      window.__bzPause = function() {
        try {
          if (ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
            ytPlayer.pauseVideo();
          }
        } catch (e) {}
      };
      window.onYouTubeIframeAPIReady = function() {
        try {
          ytPlayer = new YT.Player('yt-iframe', {
            events: {
              onReady: function(ev) {
                var dur = ev && ev.target && typeof ev.target.getDuration === 'function' ? ev.target.getDuration() : 0;
                post({ type: 'yt_ready', duration: dur || 0 });
              },
              onStateChange: function(ev) {
                var state = ev ? ev.data : -1;
                var playing = state === 1;
                var dur = ytPlayer && typeof ytPlayer.getDuration === 'function' ? ytPlayer.getDuration() : 0;
                post({ type: 'yt_state', isPlaying: playing, duration: dur || 0 });
                if (playing) {
                  startTicker();
                } else {
                  stopTicker();
                  if (ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
                    post({
                      type: 'yt_time',
                      currentTime: ytPlayer.getCurrentTime() || 0,
                      duration: dur || 0
                    });
                  }
                }
              },
              onError: function(ev) {
                post({ type: 'yt_error', code: ev ? ev.data : 0 });
              }
            }
          });
        } catch (e) {}
      };
    })();
  </script>
  <script src="https://www.youtube.com/iframe_api" async></script>
</body>
</html>`;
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
  const [courseError, setCourseError] = useState<string | null>(null);
  const [courseRetryNonce, setCourseRetryNonce] = useState(0);

  const [deviceId, setDeviceId] = useState<string>('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isAppActive, setIsAppActive] = useState(true);

  const [streamUrl, setStreamUrl] = useState<string | undefined>(undefined);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoBuffering, setVideoBuffering] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoRetryNonce, setVideoRetryNonce] = useState(0);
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
  const activeLessonIdRef = useRef(activeLessonId);
  activeLessonIdRef.current = activeLessonId;
  const currentLessonTypeRef = useRef<'VIDEO' | 'READING'>('VIDEO');
  const currentTimeRef = useRef(0);
  const durationRef = useRef(0);
  const streamUrlRef = useRef<string | undefined>(undefined);
  streamUrlRef.current = streamUrl;
  const youtubeWebViewRef = useRef<WebView | null>(null);
  const completedSentRef = useRef<Set<string>>(new Set());

  const [activeTab, setActiveTab] = useState<LearningTab>('materials');
  const [notes, setNotes] = useState('');
  const [qaTitle, setQaTitle] = useState('');
  const [questionInput, setQuestionInput] = useState('');
  const [qaThreads, setQaThreads] = useState<QaThread[]>([]);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState('');
  const [announcements, setAnnouncements] = useState<CourseAnnouncement[]>([]);

  const youtubeVideoId = useMemo(() => extractYoutubeVideoId(streamUrl), [streamUrl]);
  const youtubeEmbedHtml = useMemo(
    () => (youtubeVideoId ? buildYoutubeEmbedHtml(youtubeVideoId) : null),
    [youtubeVideoId],
  );
  const nativeVideoSource = useMemo<VideoSource>(() => {
    if (!streamUrl || youtubeVideoId || !tokenLoaded) return null;
    if (accessToken && streamUrl.startsWith(ENV.API_GATEWAY_URL)) {
      return { uri: streamUrl, headers: { Authorization: `Bearer ${accessToken}` } };
    }
    return { uri: streamUrl };
  }, [accessToken, streamUrl, tokenLoaded, youtubeVideoId]);

  const player = useVideoPlayer(null, (p) => {
    p.timeUpdateEventInterval = 1;
  });

  useEffect(() => {
    try {
      player.replace(nativeVideoSource);
    } catch {
      // Bỏ qua nếu player đang giải phóng
    }
  }, [player, nativeVideoSource]);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    durationRef.current = durationSeconds;
  }, [durationSeconds]);

  // Theo dõi deviceId + token + local notes + sync route.params.lessonId
  useEffect(() => {
    if (route.params.lessonId) {
      setActiveLessonId(route.params.lessonId);
    }
  }, [route.params.lessonId]);

  useEffect(() => {
    deviceStorage.getOrCreateDeviceId().then(setDeviceId);
    tokenStorage
      .getAccessToken()
      .then(setAccessToken)
      .finally(() => setTokenLoaded(true));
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
        try {
          youtubeWebViewRef.current?.injectJavaScript(
            'window.__bzPause && window.__bzPause(); true;',
          );
        } catch {
          // ignore
        }
        const lessonId = activeLessonIdRef.current;
        if (lessonId && isAuthenticated && !isPreviewMode) {
          offlineQueueStorage.enqueueProgress({
            lessonId,
            courseId,
            lessonType: currentLessonTypeRef.current,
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
  }, [courseId, flushOfflineQueue, isAuthenticated, isPreviewMode, player]);

  useEffect(() => {
    return () => {
      const lessonId = activeLessonIdRef.current;
      if (lessonId && isAuthenticated && !isPreviewMode && currentTimeRef.current > 0) {
        offlineQueueStorage.enqueueProgress({
          lessonId,
          courseId,
          lessonType: currentLessonTypeRef.current,
          lastPositionSeconds: Math.floor(currentTimeRef.current),
          durationSeconds: Math.floor(durationRef.current),
          isCompleted:
            durationRef.current > 0 && currentTimeRef.current >= durationRef.current * 0.9,
          clientTimestamp: new Date().toISOString(),
        });
      }
    };
  }, [courseId, isAuthenticated, isPreviewMode]);

  // Nạp khóa học + tiến độ + announcements
  useEffect(() => {
    let active = true;
    setLoadingCourse(true);
    setCourseError(null);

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
        if (!activeLessonIdRef.current) {
          const target =
            (progData?.lastAccessedLessonId &&
              allLessons.find((l) => l.id === progData.lastAccessedLessonId)) ||
            allLessons[0];
          if (target) setActiveLessonId(target.id);
        }
      } catch (err) {
        if (active) {
          const msg = extractErrorMessage(err, 'Không thể tải nội dung khóa học.');
          setCourseError(msg);
          Alert.alert('Lỗi tải khóa học', msg);
        }
      } finally {
        if (active) setLoadingCourse(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [courseId, isAuthenticated, isPreviewMode, courseRetryNonce]);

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

  currentLessonTypeRef.current = currentLesson?.type === 'reading' ? 'READING' : 'VIDEO';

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
    async (
      lessonId: string,
      notifyPreview = false,
    ): Promise<{ completed: boolean; unlockedLessonId?: string }> => {
      if (!isAuthenticated || isPreviewMode) {
        if (notifyPreview) {
          showToast('Đăng nhập và ghi danh khóa học để lưu tiến độ.');
        }
        return { completed: false };
      }
      if (completedSentRef.current.has(lessonId)) {
        return { completed: true };
      }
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
        return { completed: true, unlockedLessonId: res.nextUnlockedLessonId };
      } catch {
        completedSentRef.current.delete(lessonId);
        await offlineQueueStorage.enqueueProgress({
          lessonId,
          courseId,
          lessonType: currentLessonTypeRef.current,
          lastPositionSeconds: Math.floor(currentTimeRef.current),
          durationSeconds: Math.floor(durationRef.current),
          isCompleted: true,
          clientTimestamp: new Date().toISOString(),
        });
        showToast('Mất kết nối — tiến độ hoàn thành đã lưu vào hàng đợi đồng bộ.');
        return { completed: false };
      }
    },
    [courseId, isAuthenticated, isPreviewMode, showToast],
  );

  // Nạp playback-session + attachments + Q&A khi đổi bài học
  useEffect(() => {
    if (!currentLesson || !deviceId) return;
    let active = true;

    setStreamConflict(false);
    setStreamUrl(undefined);
    setVideoError(null);
    setVideoBuffering(false);
    setVideoLoading(currentLesson.type !== 'reading');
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
      let lastErrorMsg: string | null = null;
      let accessDenied = false;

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
              setVideoLoading(false);
              setIsPlaying(false);
            }
            return;
          }
          if (status === 403) {
            accessDenied = true;
            resolvedUrl = undefined;
          }
          lastErrorMsg = extractErrorMessage(err);
        }
      }

      if (!accessDenied && !resolvedUrl && (isPreviewMode || currentLesson.isFreePreview)) {
        try {
          const prevRes = await courseApi.getPreviewLesson(courseId, currentLesson.id);
          if (!active) return;
          if (prevRes.streamUrl) resolvedUrl = prevRes.streamUrl;
          if (prevRes.readingContent) setReadingContent(prevRes.readingContent);
          if (prevRes.durationSeconds) setDurationSeconds(prevRes.durationSeconds);
        } catch (err) {
          lastErrorMsg = lastErrorMsg || extractErrorMessage(err);
        }
      }

      if (!accessDenied) {
        try {
          const detail = await courseApi.getLessonDetailOrVideo(courseId, currentLesson.id);
          if (!active) return;
          if (!resolvedUrl && detail.streamUrl) resolvedUrl = detail.streamUrl;
          if (detail.attachments.length > 0) setAttachments(detail.attachments);
          if (detail.readingContent) setReadingContent(detail.readingContent);
          if (detail.description) setLessonDescription(detail.description);
          if (detail.durationSeconds && !durationRef.current) setDurationSeconds(detail.durationSeconds);
        } catch (err) {
          lastErrorMsg = lastErrorMsg || extractErrorMessage(err);
        }
      }

      if (active) {
        setStreamUrl(resolvedUrl);
        setVideoLoading(false);
        if (!resolvedUrl && currentLesson.type !== 'reading' && lastErrorMsg) {
          setVideoError(lastErrorMsg);
        }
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
  }, [
    currentLesson?.id,
    courseId,
    deviceId,
    isAuthenticated,
    isPreviewMode,
    currentUserId,
    videoRetryNonce,
  ]);

  // Lắng nghe sự kiện từ expo-video player
  useEffect(() => {
    const statusSub = player.addListener('statusChange', (payload) => {
      if (payload.status === 'loading') {
        setVideoBuffering(true);
      } else if (payload.status === 'readyToPlay') {
        setVideoBuffering(false);
        setVideoError(null);
        if (player.duration > 0 && player.duration !== durationRef.current) {
          setDurationSeconds(player.duration);
        }
      } else if (payload.status === 'error') {
        setVideoBuffering(false);
        setIsPlaying(false);
        setVideoError(
          payload.error?.message || 'Không thể phát nguồn video này trên trình phát di động.',
        );
      } else {
        setVideoBuffering(false);
      }
    });
    const playingSub = player.addListener('playingChange', (payload) => {
      setIsPlaying(payload.isPlaying);
    });
    const timeSub = player.addListener('timeUpdate', (payload) => {
      if (!streamUrlRef.current || !currentLesson || activeLessonIdRef.current !== currentLesson.id) {
        return;
      }
      const pos = payload.currentTime ?? 0;
      const dur = player.duration || durationRef.current;
      setCurrentTime(pos);
      if (dur > 0 && dur !== durationRef.current) {
        setDurationSeconds(dur);
      }
      if (dur > 0 && pos >= dur * 0.9 && !completedSentRef.current.has(currentLesson.id)) {
        markLessonCompleted(currentLesson.id);
      }
    });
    return () => {
      statusSub.remove();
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
            try {
              youtubeWebViewRef.current?.injectJavaScript(
                'window.__bzPause && window.__bzPause(); true;',
              );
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

  const seekVideoTo = useCallback(
    (seconds: number) => {
      const targetSec = Math.max(0, Math.floor(seconds));
      if (youtubeVideoId) {
        try {
          youtubeWebViewRef.current?.injectJavaScript(
            `window.__bzSeekTo && window.__bzSeekTo(${targetSec}); true;`,
          );
        } catch {
          // ignore
        }
        return;
      }
      try {
        player.currentTime = targetSec;
        player.play();
      } catch {
        // ignore
      }
    },
    [player, youtubeVideoId],
  );

  const handleYoutubeMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data) as {
          type?: string;
          isPlaying?: boolean;
          currentTime?: number;
          duration?: number;
          code?: number;
        };
        if (data.type === 'yt_ready' && data.duration && data.duration > 0) {
          setDurationSeconds(data.duration);
        } else if (data.type === 'yt_state') {
          setIsPlaying(Boolean(data.isPlaying));
          if (data.duration && data.duration > 0) {
            setDurationSeconds(data.duration);
          }
        } else if (data.type === 'yt_error') {
          setIsPlaying(false);
          setVideoError(
            `Không thể phát video YouTube trong trình phát nhúng (mã lỗi ${data.code ?? 'embed'}). Bạn có thể mở trực tiếp trên YouTube.`,
          );
        } else if (data.type === 'yt_time') {
          if (!currentLesson || activeLessonIdRef.current !== currentLesson.id) return;
          const pos = Number(data.currentTime ?? 0);
          const dur = Number(data.duration || durationRef.current || 0);
          setCurrentTime(pos);
          if (dur > 0 && dur !== durationRef.current) {
            setDurationSeconds(dur);
          }
          if (dur > 0 && pos >= dur * 0.9 && !completedSentRef.current.has(currentLesson.id)) {
            markLessonCompleted(currentLesson.id);
          }
        }
      } catch {
        // Bỏ qua thông điệp không hợp lệ từ WebView
      }
    },
    [currentLesson, markLessonCompleted],
  );

  const goToLessonAt = (targetIdx: number, newlyUnlockedLessonId?: string) => {
    const target = flatLessons[targetIdx];
    if (!target) return;
    if (
      targetIdx !== 0 &&
      progressDetail?.isSequential &&
      target.id !== newlyUnlockedLessonId &&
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
          title={courseError ? 'Không thể tải khóa học' : 'Chưa có nội dung bài học'}
          description={courseError || 'Khoá học này chưa có bài giảng khả dụng.'}
        />
        {courseError ? (
          <View style={{ paddingHorizontal: 24 }}>
            <AppButton
              title="Thử lại"
              variant="primary"
              block
              onPress={() => setCourseRetryNonce((n) => n + 1)}
            />
          </View>
        ) : null}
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
            onPress={() => markLessonCompleted(currentLesson.id, true)}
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

      {currentLesson.type !== 'reading' ? (
        <View style={styles.videoStage}>
          {streamConflict ? (
            <View style={styles.readingBox}>
              <EmptyState
                icon="lock"
                title="Đang phát trên thiết bị khác"
                description="Mỗi tài khoản chỉ được xem video trên 1 thiết bị tại một thời điểm (409 Conflict)."
              />
            </View>
          ) : videoLoading ? (
            <View style={styles.videoOverlayState}>
              <ActivityIndicator size="large" color={COLORS.red500} />
              <Text style={styles.videoStateTitle}>Đang tải bài giảng video…</Text>
            </View>
          ) : videoError ? (
            <View style={styles.videoOverlayState}>
              <AppIcon name="info" size={26} color={COLORS.red500} />
              <Text style={styles.videoStateTitle}>Không thể phát video</Text>
              <Text style={styles.videoStateDesc}>{videoError}</Text>
              <View style={styles.videoStateActions}>
                <AppButton
                  title="Thử lại"
                  size="sm"
                  variant="primary"
                  onPress={() => {
                    setVideoError(null);
                    setVideoRetryNonce((n) => n + 1);
                  }}
                />
                {streamUrl ? (
                  <AppButton
                    title="Mở trên YouTube"
                    size="sm"
                    variant="outlineInk"
                    onPress={() =>
                      Linking.openURL(streamUrl).catch(() =>
                        showToast('Không thể mở đường dẫn video.'),
                      )
                    }
                  />
                ) : null}
              </View>
            </View>
          ) : youtubeEmbedHtml ? (
            <View style={styles.youtubeWrap}>
              <View style={styles.youtubePlayerBox}>
                <WebView
                  ref={youtubeWebViewRef}
                  key={`${youtubeVideoId}-${videoRetryNonce}`}
                  source={{
                    html: youtubeEmbedHtml,
                    baseUrl: YOUTUBE_EMBED_ORIGIN,
                  }}
                  containerStyle={styles.youtubeWebViewContainer}
                  style={styles.youtubeWebView}
                  allowsFullscreenVideo
                  allowsInlineMediaPlayback
                  mediaPlaybackRequiresUserAction={false}
                  domStorageEnabled
                  javaScriptEnabled
                  thirdPartyCookiesEnabled
                  mixedContentMode="compatibility"
                  allowsProtectedMedia
                  setSupportMultipleWindows={false}
                  webviewDebuggingEnabled={__DEV__}
                  originWhitelist={['*']}
                  onMessage={handleYoutubeMessage}
                  onRenderProcessGone={() => {
                    setIsPlaying(false);
                    setVideoError(
                      'Trình phát WebView bị gián đoạn trên thiết bị này. Vui lòng thử lại hoặc mở trên YouTube.',
                    );
                  }}
                  onError={() =>
                    setVideoError('Không thể tải trình phát YouTube trong ứng dụng.')
                  }
                  onHttpError={(e) => {
                    if (e.nativeEvent.statusCode >= 400) {
                      setVideoError(
                        `Trình phát YouTube trả về lỗi HTTP ${e.nativeEvent.statusCode}.`,
                      );
                    }
                  }}
                />
              </View>
              {streamUrl ? (
                <View style={styles.youtubeFallbackBar}>
                  <Text style={styles.youtubeFallbackText} numberOfLines={1}>
                    Video phát từ YouTube
                  </Text>
                  <Pressable
                    onPress={() =>
                      Linking.openURL(streamUrl).catch(() =>
                        showToast('Không thể mở liên kết YouTube.'),
                      )
                    }
                    hitSlop={8}
                  >
                    <Text style={styles.youtubeFallbackLink}>Mở trên YouTube ↗</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ) : nativeVideoSource ? (
            <View style={{ position: 'relative' }}>
              <VideoView
                key={streamUrl}
                player={player}
                style={styles.videoPlayer}
                nativeControls
                contentFit="contain"
                allowsFullscreen
              />
              {videoBuffering ? (
                <View style={styles.videoBufferingOverlay} pointerEvents="none">
                  <ActivityIndicator size="large" color={COLORS.white} />
                </View>
              ) : null}
            </View>
          ) : (
            <View style={styles.videoOverlayState}>
              <AppIcon name="play" size={26} color={COLORS.ink300} />
              <Text style={styles.videoStateTitle}>Chưa có nguồn video cho bài học này</Text>
              <Text style={styles.videoStateDesc}>
                Vui lòng kiểm tra kết nối máy chủ hoặc thử tải lại.
              </Text>
              <AppButton
                title="Tải lại video"
                size="sm"
                variant="primary"
                onPress={() => setVideoRetryNonce((n) => n + 1)}
              />
            </View>
          )}
        </View>
      ) : null}

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {currentLesson.type === 'reading' ? (
          <View style={styles.readingBox}>
            <Text style={styles.readingContentText}>
              {readingContent || lessonDescription || 'Nội dung bài đọc đang được cập nhật.'}
            </Text>
          </View>
        ) : null}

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
                seekVideoTo(resumeSeconds);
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
                        Linking.openURL(att.downloadUrl).catch(() =>
                          showToast('Không thể mở tệp tài liệu này.'),
                        );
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
                              seekVideoTo(thread.videoTimestampSeconds);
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
            const outcome = await markLessonCompleted(currentLesson.id);
            if (nextLesson) {
              goToLessonAt(
                currentLessonIndex + 1,
                outcome.unlockedLessonId ?? (outcome.completed ? nextLesson.id : undefined),
              );
            } else {
              navigation.navigate('StudentTabs', { screen: 'DashboardTab' });
            }
          }}
        />
      </View>
    </View>
  );
};
