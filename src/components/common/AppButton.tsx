import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, TextStyle, ViewStyle } from 'react-native';
import { COLORS, RADIUS, SHADOWS } from '../../theme/tokens';

export type ButtonVariant = 'primary' | 'outline' | 'outlineInk' | 'ghost' | 'soft';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  block?: boolean;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  block = false,
  disabled = false,
  loading = false,
  leftIcon,
  style,
  textStyle,
}) => {
  const isDisabled = disabled || loading;
  const spinnerColor = variant === 'primary' ? COLORS.white : COLORS.red500;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        block && styles.block,
        variant === 'primary' && styles.primary,
        variant === 'outline' && styles.outline,
        variant === 'outlineInk' && styles.outlineInk,
        variant === 'ghost' && styles.ghost,
        variant === 'soft' && styles.soft,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={spinnerColor} /> : leftIcon}
      <Text
        style={[
          styles.textBase,
          size === 'sm' && styles.textSm,
          variant === 'primary' && styles.textPrimary,
          variant === 'outline' && styles.textOutline,
          variant === 'outlineInk' && styles.textInk,
          variant === 'ghost' && styles.textGhost,
          variant === 'soft' && styles.textInk,
          textStyle,
        ]}
        numberOfLines={1}
      >
        {title}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  md: {
    height: 46,
    paddingHorizontal: 20,
    borderRadius: RADIUS.md,
  },
  sm: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: RADIUS.sm,
  },
  block: {
    width: '100%',
  },
  primary: {
    backgroundColor: COLORS.red500,
    ...SHADOWS.float,
  },
  outline: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.red500,
  },
  outlineInk: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.line200,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  soft: {
    backgroundColor: COLORS.bgSoft,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
  textBase: {
    fontSize: 15,
    fontWeight: '700',
  },
  textSm: {
    fontSize: 13,
  },
  textPrimary: {
    color: COLORS.white,
  },
  textOutline: {
    color: COLORS.red500,
  },
  textInk: {
    color: COLORS.ink900,
  },
  textGhost: {
    color: COLORS.ink700,
  },
});
