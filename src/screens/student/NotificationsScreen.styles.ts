import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

export const styles = StyleSheet.create({
  markAllBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.lg,
    paddingBottom: 12,
  },
  headingTitle: {
    marginTop: 6,
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: SPACING.base,
    paddingBottom: 12,
  },
  filterPill: {
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  filterPillActive: {
    borderColor: COLORS.red500,
    backgroundColor: COLORS.red50,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink500,
  },
  filterPillTextActive: {
    color: COLORS.red500,
  },
  listWrap: {
    paddingHorizontal: SPACING.base,
    paddingBottom: 24,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
  },
  rowUnread: {
    borderColor: COLORS.red100,
    backgroundColor: COLORS.unreadBg,
  },
  rowIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.red50,
  },
  rowIconRead: {
    backgroundColor: COLORS.green50,
  },
  rowIconText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.red500,
  },
  rowIconTextRead: {
    color: COLORS.green600,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  rowTime: {
    fontSize: 11,
    color: COLORS.ink500,
  },
  rowMessage: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: COLORS.ink900,
  },
  markBtn: {
    paddingVertical: 5,
    paddingHorizontal: 4,
  },
  markBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.red500,
  },
  markBtnTextRead: {
    color: COLORS.ink500,
  },
});
