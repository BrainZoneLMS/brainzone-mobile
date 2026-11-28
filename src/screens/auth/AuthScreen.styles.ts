import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

export const styles = StyleSheet.create({
  authBrand: {
    alignItems: 'center',
    paddingTop: 26,
    paddingHorizontal: SPACING.base,
    paddingBottom: 6,
  },
  brandMark: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.red500,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brandTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.ink900,
  },
  brandSubtitle: {
    fontSize: 13,
    color: COLORS.ink500,
    marginTop: 4,
    textAlign: 'center',
  },
  segmentWrap: {
    paddingHorizontal: SPACING.base,
    paddingTop: 12,
    paddingBottom: 12,
  },
  formWrap: {
    paddingHorizontal: SPACING.base,
    paddingTop: 4,
    paddingBottom: 24,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginBottom: 18,
  },
  linkText: {
    color: COLORS.red500,
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.line200,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink300,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 10,
  },
  socialBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.line200,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  socialGlyphGoogle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.googleRed,
  },
  socialGlyphFb: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.facebookBlue,
  },
  socialLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink900,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    marginTop: 20,
  },
  switchText: {
    fontSize: 13,
    color: COLORS.ink700,
  },
  forgotTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink900,
    marginBottom: 6,
  },
  forgotDesc: {
    fontSize: 13,
    color: COLORS.ink500,
    lineHeight: 20,
    marginBottom: 18,
  },
  backGhostBtn: {
    marginTop: 8,
  },
  successBox: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 10,
  },
  successIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.green50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink900,
    marginBottom: 6,
  },
  successDesc: {
    fontSize: 13,
    color: COLORS.ink500,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 18,
  },
  successDescStrong: {
    fontWeight: '700',
    color: COLORS.ink900,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  resendMuted: {
    fontSize: 13,
    color: COLORS.ink500,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 18,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: COLORS.ink300,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    backgroundColor: COLORS.white,
  },
  checkboxChecked: {
    borderColor: COLORS.red500,
    backgroundColor: COLORS.red500,
  },
  checkText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.ink700,
  },
  checkBold: {
    fontWeight: '700',
    color: COLORS.ink900,
  },
});
