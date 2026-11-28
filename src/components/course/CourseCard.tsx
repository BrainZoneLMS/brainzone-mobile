import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS, RADIUS, SHADOWS } from '../../theme/tokens';
import { CourseItem } from '../../types/course';
import { AppIcon } from '../common/AppIcon';
import { CourseThumb } from '../common/CourseThumb';
import { Tag } from '../common/Tag';

interface CourseCardProps {
  course: CourseItem;
  onPress: () => void;
  variant?: 'horizontal' | 'featured';
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  onPress,
  variant = 'horizontal',
}) => {
  if (variant === 'featured') {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.featuredCard, pressed && styles.pressed]}
      >
        <CourseThumb
          topic={course.topic}
          imageUrl={course.thumbnailUrl}
          width="100%"
          height={130}
          borderRadius={0}
          iconSize={48}
        />
        <View style={styles.featuredBody}>
          <Tag label={course.categoryLabel} variant="red" />
          <Text style={styles.featuredTitle} numberOfLines={2}>
            {course.title}
          </Text>
          <Text style={styles.featuredInstructor}>
            {course.instructorName}
            {course.instructorTitle ? ` · ${course.instructorTitle}` : ''}
          </Text>
          <View style={styles.ratingRow}>
            <AppIcon name="star" size={14} color={COLORS.gold500} />
            <Text style={styles.ratingStrong}>{course.rating.toFixed(1)}</Text>
            <Text style={styles.ratingMuted}>· {course.studentCountLabel}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={course.priceType === 'free' ? commonStyles.priceFreeText : commonStyles.priceText}>
              {course.priceLabel}
            </Text>
            {course.originalPriceLabel ? (
              <Text style={commonStyles.priceStrikeText}>{course.originalPriceLabel}</Text>
            ) : null}
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.horizontalCard, pressed && styles.pressed]}
    >
      <CourseThumb topic={course.topic} imageUrl={course.thumbnailUrl} size={84} borderRadius={RADIUS.md} iconSize={30} />
      <View style={styles.horizontalBody}>
        <Tag
          label={course.priceType === 'free' ? 'Miễn phí' : course.categoryLabel}
          variant={course.priceType === 'free' ? 'green' : 'red'}
        />
        <Text style={styles.horizontalTitle} numberOfLines={2}>
          {course.title}
        </Text>
        <View style={styles.ratingRow}>
          <AppIcon name="star" size={13} color={COLORS.gold500} />
          <Text style={styles.ratingStrong}>{course.rating.toFixed(1)}</Text>
          <Text style={styles.ratingMuted}>{course.studentCountLabel}</Text>
        </View>
        <Text
          style={[
            course.priceType === 'free' ? commonStyles.priceFreeText : commonStyles.priceText,
            styles.priceMt,
          ]}
        >
          {course.priceLabel}
        </Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  featuredCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  featuredBody: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  featuredTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.ink900,
    marginTop: 8,
    marginBottom: 4,
    lineHeight: 20,
  },
  featuredInstructor: {
    fontSize: 13,
    color: COLORS.ink500,
    marginBottom: 8,
  },
  horizontalCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.lg,
    ...SHADOWS.card,
  },
  horizontalBody: {
    flex: 1,
    minWidth: 0,
  },
  horizontalTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
    color: COLORS.ink900,
    marginTop: 5,
    marginBottom: 6,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingStrong: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink900,
  },
  ratingMuted: {
    fontSize: 12.5,
    color: COLORS.ink500,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  priceMt: {
    marginTop: 6,
  },
  pressed: {
    opacity: 0.9,
  },
});
