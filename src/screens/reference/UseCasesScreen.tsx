import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { UUID_REGEX } from '../../api/client';
import { courseApi } from '../../api/courseApi';
import { AppIcon } from '../../components/common/AppIcon';
import { TopBar } from '../../components/common/TopBar';
import { useAuth } from '../../context/AuthContext';
import {
  COMMON_USE_CASES,
  GUEST_USE_CASES,
  STUDENT_USE_CASES,
  USE_CASE_ACTORS,
  UseCaseItem,
} from '../../data/useCasesData';
import { RootStackParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { styles } from './UseCasesScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'UseCases'>;

export const UseCasesScreen: React.FC<Props> = ({ navigation }) => {
  const { isAuthenticated } = useAuth();

  const resolveDemoCourseId = async (): Promise<string | undefined> => {
    try {
      const page = await courseApi.getCourses({ page: 0, size: 1 });
      return page.items[0]?.id;
    } catch {
      return undefined;
    }
  };

  const handlePressUseCase = async (uc: UseCaseItem) => {
    if (!uc.targetRoute || uc.isBackground) return;
    if (uc.targetRoute === 'CourseDetail' && uc.targetParams?.courseId) {
      const cid = UUID_REGEX.test(uc.targetParams.courseId)
        ? uc.targetParams.courseId
        : await resolveDemoCourseId();
      if (cid) navigation.navigate('CourseDetail', { courseId: cid });
      else navigation.navigate('CoursesCatalog');
    } else if (uc.targetRoute === 'Learning' && uc.targetParams?.courseId) {
      const cid = UUID_REGEX.test(uc.targetParams.courseId)
        ? uc.targetParams.courseId
        : await resolveDemoCourseId();
      if (cid) navigation.navigate('Learning', { courseId: cid });
      else navigation.navigate('CoursesCatalog');
    } else if (uc.targetRoute === 'Auth') {
      navigation.navigate('Auth', {
        initialTab: (uc.targetParams?.initialTab as 'login' | 'register') ?? 'login',
        initialSubView: uc.targetParams?.initialSubView as 'form' | 'forgot' | undefined,
      });
    } else if (uc.targetRoute === 'Quiz') {
      const qid = uc.targetParams?.quizId;
      if (qid && UUID_REGEX.test(qid)) {
        navigation.navigate('Quiz', { quizId: qid });
      } else if (isAuthenticated) {
        navigation.navigate('QuizList');
      } else {
        navigation.navigate('Auth', { initialTab: 'login' });
      }
    } else if (uc.targetRoute === 'CoursesCatalog') {
      navigation.navigate('CoursesCatalog');
    } else if (uc.targetRoute === 'StudentTabs') {
      if (isAuthenticated) navigation.navigate('StudentTabs');
      else navigation.navigate('Auth', { initialTab: 'login' });
    } else if (uc.targetRoute === 'Notifications') {
      if (isAuthenticated) navigation.navigate('Notifications');
      else navigation.navigate('Auth', { initialTab: 'login' });
    }
  };

  const renderGroup = (title: string, codeRange: string, items: UseCaseItem[]) => (
    <View style={commonStyles.sectionCompactTop}>
      <View style={styles.groupTitleRow}>
        <View style={styles.groupDot} />
        <Text style={styles.groupTitle}>{title}</Text>
        <Text style={styles.groupCode}>{codeRange}</Text>
      </View>

      {items.map((uc) => (
        <View key={uc.code} style={styles.ucCard}>
          <View style={styles.ucHead}>
            <View style={styles.ucCodeBadge}>
              <Text style={styles.ucCodeText}>{uc.code}</Text>
            </View>
            <Text style={styles.ucName}>{uc.name}</Text>
          </View>
          <Text style={styles.ucDesc}>{uc.description}</Text>

          <Pressable
            disabled={uc.isBackground}
            onPress={() => handlePressUseCase(uc)}
            style={[styles.ucLink, uc.isBackground && styles.ucLinkMuted]}
          >
            <AppIcon
              name={uc.isBackground ? 'clock' : 'chevronRight'}
              size={12}
              color={COLORS.ink700}
            />
            <Text style={styles.ucLinkText}>{uc.screenLabel}</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title="Sơ đồ chức năng hệ thống"
        leftIcon="back"
        leftAccessibilityLabel="Quay lại"
        onLeftPress={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[commonStyles.section, { paddingBottom: 6 }]}>
          <Text style={commonStyles.mutedText}>
            Toàn bộ nghiệp vụ Mobile LMS chỉ tập trung vào Khách vãng lai và Học viên. Mỗi use case bên dưới có gắn màn hình React Native tương ứng.
          </Text>
        </View>

        <View style={[commonStyles.section, { paddingBottom: 8 }]}>
          <Text style={commonStyles.sectionTitle}>Tác nhân & phạm vi truy cập</Text>
        </View>

        <View style={styles.actorMap}>
          {USE_CASE_ACTORS.map((actor, idx) => (
            <View key={actor.id} style={styles.actorRow}>
              <View style={styles.actorLeftCol}>
                <View style={[styles.actorIcon, actor.accentRed && styles.actorIconRed]}>
                  <AppIcon
                    name={actor.accentRed ? 'certificate' : 'user'}
                    size={20}
                    color={COLORS.white}
                  />
                </View>
                {idx < USE_CASE_ACTORS.length - 1 ? <View style={styles.actorLine} /> : null}
              </View>

              <View style={styles.actorBody}>
                <Text style={styles.actorTitle}>{actor.title}</Text>
                <Text style={styles.actorSub}>{actor.subtitle}</Text>
                <View style={styles.targetsWrap}>
                  {actor.targets.map((target) => (
                    <View key={target} style={styles.targetChip}>
                      <Text style={styles.targetChipText}>{target}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          ))}
        </View>

        {renderGroup('Khách vãng lai', 'UC-GUEST-01..04', GUEST_USE_CASES)}
        {renderGroup('Người dùng xác thực dùng chung', 'UC-COM-01..06', COMMON_USE_CASES)}
        {renderGroup('Nghiệp vụ Học viên', 'UC-STU-01..10', STUDENT_USE_CASES)}

        <View style={commonStyles.sectionCompactTop}>
          <View style={commonStyles.legendNote}>
            <AppIcon name="info" size={16} color={COLORS.ink700} />
            <Text style={commonStyles.legendNoteText}>
              UC-COM-02 (gia hạn token) là xử lý nền trong `src/api/client.ts`, không có màn hình UI riêng. Các màn hình Admin và Instructor được loại bỏ hoàn toàn khỏi ứng dụng Mobile.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};
