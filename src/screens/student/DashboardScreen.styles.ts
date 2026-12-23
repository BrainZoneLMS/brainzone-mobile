import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

export const styles = StyleSheet.create({
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.red500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },
  greetingSection: {
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.lg,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  greetingTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  statRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: SPACING.base,
    paddingBottom: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 4,
  },
  statStrong: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.ink500,
  },
  continueStack: {
    gap: 10,
  },
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  continueTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink900,
    marginBottom: 6,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  progressPct: {
    fontSize: 12.5,
    color: COLORS.ink500,
    fontWeight: '600',
  },
  quizResultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  quizResultRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
    marginBottom: 4,
    paddingBottom: 10,
  },
  quizResultTitle: {
    flex: 1,
    marginRight: 10,
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.ink900,
  },
  quizResultScore: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.green600,
  },
});
