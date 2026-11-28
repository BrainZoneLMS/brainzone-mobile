import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

export const styles = StyleSheet.create({
  statRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.lg,
    paddingBottom: 10,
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
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.ink500,
    textAlign: 'center',
  },
  courseStack: {
    gap: 10,
  },
  courseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  courseTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink900,
    marginBottom: 6,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressPct: {
    fontSize: 12.5,
    color: COLORS.ink500,
    fontWeight: '600',
  },
  historyCard: {
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
  },
  historyRowLast: {
    borderBottomWidth: 0,
  },
  historyTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink900,
  },
  historyMeta: {
    fontSize: 12,
    color: COLORS.ink500,
    marginTop: 2,
  },
  historyScore: {
    fontSize: 14,
    fontWeight: '800',
    marginRight: 4,
  },
});
