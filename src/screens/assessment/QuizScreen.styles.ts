import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

export const styles = StyleSheet.create({
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.red50,
  },
  timerText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.red500,
  },
  progressSection: {
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.lg,
    paddingBottom: 8,
  },
  progressMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  progressMetaText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.ink500,
  },
  questionCard: {
    padding: SPACING.base,
  },
  questionNumber: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.red500,
    marginBottom: 8,
  },
  questionTitle: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 24,
    color: COLORS.ink900,
  },
  optionsList: {
    gap: 10,
    marginTop: 16,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.line200,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
  },
  optionBtnSelected: {
    borderColor: COLORS.red500,
    backgroundColor: COLORS.red50,
  },
  optionLetter: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetterSelected: {
    backgroundColor: COLORS.red500,
  },
  optionLetterText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink700,
  },
  optionLetterTextSelected: {
    color: COLORS.white,
  },
  optionText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.ink900,
    lineHeight: 19,
  },
  bottomBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  submitBtn: {
    marginTop: 10,
  },
  resultCard: {
    paddingVertical: 30,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  resultIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.green50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  resultScore: {
    fontSize: 38,
    fontWeight: '800',
    color: COLORS.red500,
    marginVertical: 8,
  },
  resultMsg: {
    fontSize: 13,
    color: COLORS.ink500,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  retryBtn: {
    marginTop: 6,
  },
  overviewCard: {
    padding: SPACING.base,
    gap: 10,
  },
  overviewMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line200,
  },
  overviewMetaLabel: {
    fontSize: 13,
    color: COLORS.ink500,
  },
  overviewMetaValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink900,
    flexShrink: 1,
    textAlign: 'right',
  },
  reviewCard: {
    padding: SPACING.base,
    marginTop: 12,
    gap: 6,
  },
  explanationText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.ink700,
    backgroundColor: COLORS.bgSoft,
    padding: 10,
    borderRadius: RADIUS.sm,
    marginTop: 6,
  },
});
