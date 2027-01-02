import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { courseApi, CourseQueryParams } from '../../api/courseApi';
import { extractErrorMessage } from '../../api/mappers';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { AppInput } from '../../components/common/AppInput';
import { EmptyState } from '../../components/common/EmptyState';
import { TopBar } from '../../components/common/TopBar';
import { CourseCard } from '../../components/course/CourseCard';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { CourseItem } from '../../types/course';
import { styles } from './CoursesScreen.styles';

type FilterKey = 'all' | 'free' | 'paid' | 'basic' | 'advanced';

const FILTER_CHIPS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'free', label: 'Miễn phí' },
  { key: 'paid', label: 'Trả phí' },
  { key: 'basic', label: 'Cơ bản' },
  { key: 'advanced', label: 'Nâng cao' },
];

const PAGE_SIZE = 10;

export const CoursesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute();
  const { showToast } = useToast();

  const routeParams = route.params as { initialCategory?: string; categoryId?: string } | undefined;

  const [searchQuery, setSearchQuery] = useState(
    !routeParams?.categoryId ? routeParams?.initialCategory ?? '' : '',
  );
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  const [categoryId, setCategoryId] = useState<string | undefined>(routeParams?.categoryId);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isLastPage, setIsLastPage] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (routeParams?.categoryId) {
      setCategoryId(routeParams.categoryId);
      setSearchQuery('');
      setDebouncedSearch('');
    } else if (routeParams?.initialCategory) {
      setCategoryId(undefined);
      setSearchQuery(routeParams.initialCategory);
      setDebouncedSearch(routeParams.initialCategory);
    }
  }, [routeParams?.categoryId, routeParams?.initialCategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchCourses = useCallback(
    async (targetPage: number, mode: 'replace' | 'append' | 'refresh') => {
      if (mode === 'append') setLoadingMore(true);
      else if (mode === 'refresh') setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);

      try {
        const params: CourseQueryParams = {
          page: targetPage,
          size: PAGE_SIZE,
          sort: 'rating',
        };
        if (debouncedSearch) params.search = debouncedSearch;
        if (categoryId) params.categoryId = categoryId;
        if (activeFilter === 'free') params.isFree = true;
        else if (activeFilter === 'paid') params.isFree = false;
        else if (activeFilter === 'basic') params.level = 'BEGINNER';
        else if (activeFilter === 'advanced') params.level = 'ADVANCED';

        const res = await courseApi.getCourses(params);
        setCourses((prev) => (mode === 'append' ? [...prev, ...res.items] : res.items));
        setPage(res.page);
        setTotalElements(res.totalElements);
        setIsLastPage(res.isLast);
      } catch (err) {
        const msg = extractErrorMessage(err, 'Không thể tải danh sách khóa học.');
        if (mode === 'replace') {
          setErrorMsg(msg);
          setCourses([]);
        } else {
          showToast(msg);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [debouncedSearch, categoryId, activeFilter, showToast],
  );

  useEffect(() => {
    fetchCourses(0, 'replace');
  }, [fetchCourses]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setCategoryId(undefined);
    setActiveFilter('all');
    showToast('Đã đặt lại bộ lọc khoá học.');
  };

  return (
    <View testID="courses-screen" style={commonStyles.screen}>
      <TopBar
        title="Khoá học"
        leftIcon={navigation.canGoBack() ? 'back' : undefined}
        leftAccessibilityLabel="Quay lại"
        onLeftPress={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightElement={
          <Pressable
            onPress={handleResetFilters}
            accessibilityLabel="Đặt lại bộ lọc"
            style={styles.filterActionBtn}
          >
            <AppIcon name="filter" size={19} color={COLORS.ink900} />
          </Pressable>
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => fetchCourses(0, 'refresh')} />
        }
      >
        <View style={styles.searchSection}>
          <AppInput
            leadingIcon="search"
            placeholder="Tìm kiếm khoá học..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            containerStyle={{ marginBottom: 0 }}
          />
        </View>

        <View style={styles.chipSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRowContent}
          >
            {categoryId ? (
              <Pressable
                onPress={() => setCategoryId(undefined)}
                style={[styles.chip, styles.chipActive]}
              >
                <Text style={[styles.chipText, styles.chipTextActive]}>
                  {routeParams?.initialCategory || 'Danh mục'} ✕
                </Text>
              </Pressable>
            ) : null}
            {FILTER_CHIPS.map((chip) => {
              const isActive = chip.key === activeFilter;
              return (
                <Pressable
                  key={chip.key}
                  testID={`filter-chip-${chip.key}`}
                  onPress={() => setActiveFilter(chip.key)}
                  style={[styles.chip, isActive && styles.chipActive]}
                >
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.listSection}>
          {loading ? (
            <ActivityIndicator color={COLORS.red500} style={{ marginVertical: 28 }} />
          ) : errorMsg ? (
            <EmptyState
              icon="search"
              title="Lỗi tải dữ liệu"
              description={errorMsg}
            />
          ) : courses.length === 0 ? (
            <EmptyState
              icon="search"
              title="Không tìm thấy khoá học phù hợp"
              description="Thử chọn bộ lọc khác hoặc đổi từ khóa tìm kiếm."
            />
          ) : (
            courses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onPress={() => navigation.navigate('CourseDetail', { courseId: course.id })}
              />
            ))
          )}

          {!loading && !isLastPage && courses.length < totalElements ? (
            <AppButton
              title={loadingMore ? 'Đang tải thêm…' : 'Xem thêm khoá học'}
              variant="outlineInk"
              block
              loading={loadingMore}
              onPress={() => fetchCourses(page + 1, 'append')}
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
};
