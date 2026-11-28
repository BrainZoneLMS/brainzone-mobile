import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS } from '../../theme/tokens';
import { AppIcon, AppIconName } from './AppIcon';

interface TopBarProps {
  title?: string;
  titleAlign?: 'center' | 'left';
  customTitle?: React.ReactNode;
  subtitle?: string;
  leftIcon?: AppIconName;
  leftAccessibilityLabel?: string;
  onLeftPress?: () => void;
  rightElement?: React.ReactNode;
  plain?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  titleAlign = 'center',
  customTitle,
  subtitle,
  leftIcon,
  leftAccessibilityLabel,
  onLeftPress,
  rightElement,
  plain = false,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, 10) },
        plain && styles.plain,
      ]}
    >
      {leftIcon && onLeftPress ? (
        <Pressable
          onPress={onLeftPress}
          accessibilityRole="button"
          accessibilityLabel={leftAccessibilityLabel}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
        >
          <AppIcon name={leftIcon} size={20} color={COLORS.ink900} />
        </Pressable>
      ) : (
        <View style={styles.spacer} />
      )}

      <View style={styles.titleWrap}>
        {customTitle ? (
          customTitle
        ) : (
          <>
            <Text
              numberOfLines={1}
              style={[
                styles.title,
                titleAlign === 'left' && styles.titleLeft,
                Boolean(subtitle) && styles.titleWithSub,
              ]}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} style={styles.subtitle}>
                {subtitle}
              </Text>
            ) : null}
          </>
        )}
      </View>

      {rightElement ? rightElement : <View style={styles.spacer} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
    minHeight: 56,
  },
  plain: {
    borderBottomColor: 'transparent',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    backgroundColor: COLORS.bgSoft,
  },
  spacer: {
    width: 44,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink900,
  },
  titleLeft: {
    textAlign: 'left',
  },
  titleWithSub: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 11.5,
    color: COLORS.ink500,
    marginTop: 1,
  },
});
