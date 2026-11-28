import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

export const styles = StyleSheet.create({
  actorMap: {
    paddingHorizontal: SPACING.base,
    paddingBottom: 8,
  },
  actorRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actorLeftCol: {
    alignItems: 'center',
  },
  actorIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.navy950,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actorIconRed: {
    backgroundColor: COLORS.red500,
  },
  actorLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.line200,
    marginVertical: 4,
  },
  actorBody: {
    flex: 1,
    paddingBottom: 16,
  },
  actorTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.ink900,
    marginBottom: 2,
  },
  actorSub: {
    fontSize: 12,
    color: COLORS.ink500,
    marginBottom: 8,
    lineHeight: 17,
  },
  targetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  targetChip: {
    backgroundColor: COLORS.bgSoft,
    borderWidth: 1,
    borderColor: COLORS.line200,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  targetChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink700,
  },
  groupTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  groupDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.red500,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  groupCode: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.ink500,
  },
  ucCard: {
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.md,
    padding: 13,
    marginBottom: 10,
    backgroundColor: COLORS.white,
  },
  ucHead: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  ucCodeBadge: {
    backgroundColor: COLORS.red50,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ucCodeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.red500,
  },
  ucName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink900,
    flex: 1,
  },
  ucDesc: {
    fontSize: 12.5,
    color: COLORS.ink500,
    lineHeight: 19,
    marginBottom: 8,
  },
  ucLink: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.bgSoft,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  ucLinkMuted: {
    opacity: 0.6,
  },
  ucLinkText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink700,
  },
});
