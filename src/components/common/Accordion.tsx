import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../../theme/tokens';
import { AppIcon } from './AppIcon';

interface AccordionProps {
  title: string;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  variant?: 'boxed' | 'simpleRow';
  leadingIcon?: React.ReactNode;
  children: React.ReactNode;
}

export const Accordion: React.FC<AccordionProps> = ({
  title,
  defaultOpen = false,
  open,
  onToggle,
  variant = 'boxed',
  leadingIcon,
  children,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = open !== undefined ? open : internalOpen;

  const handlePress = () => {
    const next = !isOpen;
    if (open === undefined) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  };

  if (variant === 'simpleRow') {
    return (
      <View style={styles.simpleContainer}>
        <Pressable
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          style={styles.simpleHeader}
        >
          {leadingIcon}
          <Text style={styles.simpleTitle}>{title}</Text>
          <View style={[styles.chevWrap, isOpen && styles.chevRotated]}>
            <AppIcon name="chevronDown" size={16} color={COLORS.ink300} />
          </View>
        </Pressable>
        {isOpen ? <View style={styles.simpleBody}>{children}</View> : null}
      </View>
    );
  }

  return (
    <View style={styles.boxedContainer}>
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={styles.boxedHeader}
      >
        <Text style={styles.boxedTitle}>{title}</Text>
        <View style={[styles.chevWrap, isOpen && styles.chevRotated]}>
          <AppIcon name="chevronDown" size={16} color={COLORS.ink500} />
        </View>
      </Pressable>
      {isOpen ? <View style={styles.boxedBody}>{children}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  boxedContainer: {
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    marginBottom: 10,
    backgroundColor: COLORS.white,
  },
  boxedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: COLORS.bgSoft,
    gap: 8,
  },
  boxedTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink900,
  },
  boxedBody: {
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 12,
  },
  simpleContainer: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
  },
  simpleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  simpleTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
    color: COLORS.ink900,
  },
  simpleBody: {
    paddingHorizontal: 4,
    paddingTop: 4,
    paddingBottom: 16,
  },
  chevWrap: {
    transform: [{ rotate: '0deg' }],
  },
  chevRotated: {
    transform: [{ rotate: '180deg' }],
  },
});
