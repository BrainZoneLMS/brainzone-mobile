import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

export const styles = StyleSheet.create({
  topLogoutBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgotLinkRow: {
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  forgotLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.red500,
  },
  profileHeroCard: {
    alignItems: 'center',
    padding: SPACING.base,
  },
  avatarEditBtn: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.bgSoft,
  },
  avatarEditText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.red500,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink900,
    marginTop: 12,
  },
  profileEmail: {
    fontSize: 13,
    color: COLORS.ink500,
    marginTop: 3,
    marginBottom: 10,
  },
  menuCard: {
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconDanger: {
    backgroundColor: COLORS.red50,
  },
  purchaseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 9,
  },
  purchaseRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
  },
  purchaseTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.ink900,
  },
  purchaseDate: {
    fontSize: 11.5,
    color: COLORS.ink500,
    marginTop: 2,
  },
  purchaseAmount: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
  },
  navRowLast: {
    borderBottomWidth: 0,
  },
  navRowLabel: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
    color: COLORS.ink900,
  },
  navRowLabelDanger: {
    color: COLORS.red500,
  },
});
