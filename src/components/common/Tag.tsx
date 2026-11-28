import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { resolveMediaUrl } from '../../config/env';
import { COLORS, RADIUS } from '../../theme/tokens';

export type TagVariant = 'red' | 'gold' | 'green' | 'ink';

interface TagProps {
  label: string;
  variant?: TagVariant;
}

export const Tag: React.FC<TagProps> = ({ label, variant = 'red' }) => {
  return (
    <View style={[styles.tag, variantStyles[variant]]}>
      <Text style={[styles.text, variantTextStyles[variant]]}>{label}</Text>
    </View>
  );
};

interface AvatarProps {
  initials: string;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const Avatar: React.FC<AvatarProps> = ({ initials, avatarUrl, size = 'sm' }) => {
  const dimension = size === 'xs' ? 24 : size === 'sm' ? 30 : size === 'md' ? 38 : 64;
  const fontSize = size === 'xs' ? 9.5 : size === 'sm' ? 12 : size === 'md' ? 14 : 22;
  const resolvedUrl = resolveMediaUrl(avatarUrl);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [resolvedUrl]);

  if (resolvedUrl && !imageError) {
    return (
      <Image
        source={{ uri: resolvedUrl }}
        onError={() => setImageError(true)}
        style={[
          styles.avatarImage,
          {
            width: dimension,
            height: dimension,
            borderRadius: dimension / 2,
          },
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.avatar,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
        },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize }]}>{initials}</Text>
    </View>
  );
};

interface ProgressBarProps {
  percent: number;
  color?: string;
  trackColor?: string;
  height?: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percent,
  color = COLORS.red500,
  trackColor = COLORS.line200,
  height = 6,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <View style={[styles.track, { backgroundColor: trackColor, height }]}>
      <View style={[styles.fill, { width: `${clamped}%`, backgroundColor: color }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
  avatar: {
    backgroundColor: COLORS.red500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    backgroundColor: COLORS.bgSoft,
  },
  avatarText: {
    color: COLORS.white,
    fontWeight: '800',
  },
  track: {
    width: '100%',
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
});

const variantStyles = StyleSheet.create({
  red: { backgroundColor: COLORS.red50 },
  gold: { backgroundColor: COLORS.gold50 },
  green: { backgroundColor: COLORS.green50 },
  ink: { backgroundColor: COLORS.bgSoft },
});

const variantTextStyles = StyleSheet.create({
  red: { color: COLORS.red500 },
  gold: { color: COLORS.gold700 },
  green: { color: COLORS.green600 },
  ink: { color: COLORS.ink700 },
});
