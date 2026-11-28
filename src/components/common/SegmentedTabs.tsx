import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../../theme/tokens';

export interface TabOption<T extends string> {
  key: T;
  label: string;
}

interface UnderlineTabBarProps<T extends string> {
  tabs: TabOption<T>[];
  activeKey: T;
  onChange: (key: T) => void;
}

export function UnderlineTabBar<T extends string>({
  tabs,
  activeKey,
  onChange,
}: UnderlineTabBarProps<T>) {
  return (
    <View style={styles.tabBar}>
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChange(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={[styles.tabItem, isActive && styles.tabItemActive]}
          >
            <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

interface PillSegmentProps<T extends string> {
  options: TabOption<T>[];
  activeKey: T;
  onChange: (key: T) => void;
}

export function PillSegment<T extends string>({
  options,
  activeKey,
  onChange,
}: PillSegmentProps<T>) {
  return (
    <View style={styles.segment}>
      {options.map((opt) => {
        const isActive = opt.key === activeKey;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={[styles.segmentBtn, isActive && styles.segmentBtnActive]}
          >
            <Text style={[styles.segmentText, isActive && styles.segmentTextActive]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    gap: 22,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
    paddingHorizontal: 16,
  },
  tabItem: {
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  tabItemActive: {
    borderBottomColor: COLORS.red500,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink500,
  },
  tabTextActive: {
    color: COLORS.red500,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgSoft,
    borderRadius: RADIUS.pill,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.white,
    shadowColor: '#17171C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink500,
  },
  segmentTextActive: {
    color: COLORS.red500,
  },
});
