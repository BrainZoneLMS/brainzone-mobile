import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

export const styles = StyleSheet.create({
  topUserBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introSection: {
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.lg,
    paddingBottom: 8,
  },
  introTitle: {
    marginTop: 7,
    marginBottom: 6,
    fontSize: 21,
    fontWeight: '800',
    lineHeight: 28,
    color: COLORS.ink900,
  },
  groupSection: {
    paddingHorizontal: SPACING.base,
    paddingTop: 14,
    paddingBottom: 8,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  groupCount: {
    fontSize: 13,
    color: COLORS.ink500,
    fontWeight: '600',
  },
  quizList: {
    gap: 9,
  },
  quizCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line200,
    backgroundColor: COLORS.white,
  },
  quizCardPressed: {
    backgroundColor: COLORS.bgSoft,
  },
  quizIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizIconRed: {
    backgroundColor: COLORS.red50,
  },
  quizIconBlue: {
    backgroundColor: COLORS.blue50,
  },
  quizIconGold: {
    backgroundColor: '#FFF4D9',
  },
  quizIconText: {
    fontSize: 11,
    fontWeight: '800',
  },
  quizCardBody: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  quizCardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink900,
  },
  quizCardMeta: {
    fontSize: 11.5,
    color: COLORS.ink500,
  },
});
