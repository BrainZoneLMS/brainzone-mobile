import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING } from './tokens';

export const commonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  section: {
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.lg,
  },
  sectionCompactTop: {
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.red500,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.red500,
    letterSpacing: 0.4,
  },
  mutedText: {
    fontSize: 13,
    color: COLORS.ink500,
    lineHeight: 19,
  },
  card: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.lg,
    ...SHADOWS.card,
  },
  cardPad: {
    padding: SPACING.base,
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flex1Min0: {
    flex: 1,
    minWidth: 0,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.line200,
    backgroundColor: COLORS.white,
  },
  legendNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.bgSoft,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  legendNoteText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.ink700,
    lineHeight: 18,
  },
  priceText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.red500,
  },
  priceFreeText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.green600,
  },
  priceStrikeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.ink300,
    textDecorationLine: 'line-through',
  },
});
