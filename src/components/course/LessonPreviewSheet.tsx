import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { courseApi } from '../../api/courseApi';
import { COLORS, RADIUS, SHADOWS } from '../../theme/tokens';
import { LessonSummary } from '../../types/course';
import { AppButton } from '../common/AppButton';
import { AppIcon } from '../common/AppIcon';
import { Tag } from '../common/Tag';

interface LessonPreviewSheetProps {
  courseId: string;
  lesson: LessonSummary | null;
  onClose: () => void;
  onLearnLesson: () => void;
}

export const LessonPreviewSheet: React.FC<LessonPreviewSheetProps> = ({
  courseId,
  lesson,
  onClose,
  onLearnLesson,
}) => {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [readingText, setReadingText] = useState<string | undefined>(undefined);
  const [hasStreamUrl, setHasStreamUrl] = useState(false);

  useEffect(() => {
    if (!lesson || !courseId) {
      setReadingText(undefined);
      setHasStreamUrl(false);
      return;
    }

    let active = true;
    setLoading(true);
    courseApi
      .getPreviewLesson(courseId, lesson.id)
      .then((res) => {
        if (!active) return;
        setReadingText(res.readingContent || lesson.readingContent || lesson.description);
        setHasStreamUrl(Boolean(res.streamUrl));
      })
      .catch(() => {
        if (!active) return;
        setReadingText(lesson.readingContent || lesson.description);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId, lesson]);

  if (!lesson) return null;

  return (
    <Modal visible={Boolean(lesson)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.dialog, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>
          <Pressable
            onPress={onClose}
            accessibilityLabel="Đóng xem trước"
            style={styles.closeBtn}
          >
            <AppIcon name="close" size={16} color={COLORS.ink700} />
          </Pressable>

          <Tag label={lesson.isFreePreview ? 'Học thử miễn phí' : 'Nội dung bài học'} variant="green" />
          <Text testID="lesson-preview-title" style={styles.title}>{lesson.title}</Text>
          <Text style={styles.meta}>
            Thời lượng {lesson.durationLabel} {hasStreamUrl ? '· Sẵn sàng phát video' : ''}
          </Text>

          {loading ? (
            <ActivityIndicator color={COLORS.red500} style={{ marginVertical: 20 }} />
          ) : (
            <ScrollView style={{ maxHeight: 180 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.description}>
                {readingText ||
                  `Nội dung bài học "${lesson.title}", hỗ trợ học thử và đồng bộ tiến độ trên ứng dụng.`}
              </Text>
            </ScrollView>
          )}

          <View style={styles.highlights}>
            <View style={styles.highlightChip}>
              <Text style={styles.highlightText}>
                {lesson.type === 'reading' ? 'Bài đọc chuyên sâu' : 'Video bài giảng'}
              </Text>
            </View>
            <View style={styles.highlightChip}>
              <Text style={styles.highlightText}>Học thử trực tiếp</Text>
            </View>
          </View>

          <AppButton title="Mở trình phát bài học" variant="primary" block onPress={onLearnLesson} />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.backdrop,
  },
  dialog: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    paddingHorizontal: 18,
    paddingTop: 24,
    ...SHADOWS.sheet,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  title: {
    marginTop: 12,
    marginRight: 40,
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 25,
    color: COLORS.ink900,
  },
  meta: {
    marginTop: 5,
    color: COLORS.red500,
    fontSize: 12,
    fontWeight: '700',
  },
  description: {
    marginTop: 14,
    color: COLORS.ink700,
    fontSize: 13.5,
    lineHeight: 21,
  },
  highlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginVertical: 16,
  },
  highlightChip: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bgSoft,
  },
  highlightText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.ink700,
  },
});
