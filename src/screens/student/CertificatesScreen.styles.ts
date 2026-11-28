import { StyleSheet } from 'react-native';
import { COLORS, FONT_FAMILY, RADIUS } from '../../theme/tokens';

export const styles = StyleSheet.create({
  introText: {
    fontSize: 13,
    color: COLORS.ink500,
    lineHeight: 20,
    marginBottom: 14,
  },
  listStack: {
    gap: 12,
  },
  certCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  badge: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeEarned: {
    backgroundColor: COLORS.gold50,
  },
  badgeLocked: {
    backgroundColor: COLORS.bgSoft,
  },
  certTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  certTitleLocked: {
    color: COLORS.ink500,
  },
  certSub: {
    fontSize: 12.5,
    color: COLORS.ink500,
    marginTop: 2,
    lineHeight: 17,
  },
  certUuid: {
    fontSize: 11,
    color: COLORS.ink300,
    fontFamily: FONT_FAMILY.mono,
    marginTop: 3,
  },
});
