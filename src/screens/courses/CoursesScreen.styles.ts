import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

export const styles = StyleSheet.create({
  filterActionBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchSection: {
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.lg,
    paddingBottom: 6,
  },
  chipSection: {
    paddingBottom: 6,
  },
  chipRowContent: {
    paddingHorizontal: SPACING.base,
    paddingVertical: 4,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.line200,
    backgroundColor: COLORS.white,
  },
  chipActive: {
    borderColor: COLORS.red500,
    backgroundColor: COLORS.red50,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.ink700,
  },
  chipTextActive: {
    color: COLORS.red500,
  },
  listSection: {
    paddingHorizontal: SPACING.base,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 12,
  },
});
