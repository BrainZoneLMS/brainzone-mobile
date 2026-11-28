import React, { useEffect, useState } from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, Line, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { resolveMediaUrl } from '../../config/env';
import { COLORS, RADIUS } from '../../theme/tokens';
import { CourseTopic } from '../../types/course';
import { AppIcon, AppIconName } from './AppIcon';

interface CourseThumbProps {
  topic: CourseTopic;
  imageUrl?: string | null;
  size?: number;
  width?: number | '100%';
  height?: number;
  borderRadius?: number;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

const TOPIC_BG: Record<CourseTopic, string> = {
  code: COLORS.topicCode,
  data: COLORS.topicData,
  design: COLORS.topicDesign,
  marketing: COLORS.topicMarketing,
  biz: COLORS.topicBiz,
};

const TOPIC_ICON: Record<CourseTopic, AppIconName> = {
  code: 'code',
  data: 'data',
  design: 'design',
  marketing: 'marketing',
  biz: 'biz',
};

export const CourseThumb: React.FC<CourseThumbProps> = ({
  topic,
  imageUrl,
  size,
  width,
  height,
  borderRadius = RADIUS.md,
  iconSize = 28,
  style,
  children,
}) => {
  const finalWidth = size ?? width ?? 84;
  const finalHeight = size ?? height ?? 84;
  const resolvedUrl = resolveMediaUrl(imageUrl);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [resolvedUrl]);

  return (
    <View
      style={[
        styles.container,
        {
          width: finalWidth,
          height: finalHeight,
          borderRadius,
          backgroundColor: TOPIC_BG[topic] ?? COLORS.navy950,
        },
        style,
      ]}
    >
      {resolvedUrl && !imageError ? (
        <Image
          source={{ uri: resolvedUrl }}
          onError={() => setImageError(true)}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />
      ) : (
        <Svg style={StyleSheet.absoluteFillObject} width="100%" height="100%">
          <Defs>
            <RadialGradient id={`glowRed-${topic}`} cx="15%" cy="10%" r="65%">
              <Stop offset="0%" stopColor="#E5382E" stopOpacity="0.35" />
              <Stop offset="100%" stopColor="#E5382E" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={`glowBlue-${topic}`} cx="90%" cy="95%" r="60%">
              <Stop offset="0%" stopColor="#3C78FF" stopOpacity="0.30" />
              <Stop offset="100%" stopColor="#3C78FF" stopOpacity="0" />
            </RadialGradient>
            <Pattern id={`grid-${topic}`} width="14" height="14" patternUnits="userSpaceOnUse">
              <Line x1="0" y1="0" x2="14" y2="0" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
              <Line x1="0" y1="0" x2="0" y2="14" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#glowRed-${topic})`} />
          <Rect width="100%" height="100%" fill={`url(#glowBlue-${topic})`} />
          <Rect width="100%" height="100%" fill={`url(#grid-${topic})`} />
        </Svg>
      )}

      {children ? (
        children
      ) : !resolvedUrl || imageError ? (
        <AppIcon name={TOPIC_ICON[topic] ?? 'monitor'} size={iconSize} color={COLORS.white} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
});
