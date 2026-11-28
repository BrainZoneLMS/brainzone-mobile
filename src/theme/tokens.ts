import { Platform, ViewStyle } from 'react-native';

export const COLORS = {
  // Brand Red
  red50: '#FDECEB',
  red100: '#FBD8D6',
  red500: '#E5382E',
  red600: '#CC2E25',
  red700: '#A8241D',

  // Dark Studio Navy (Hero & Course Thumbnails)
  navy950: '#0A0E17',
  navy900: '#0E1424',
  navy800: '#161D33',

  // Semantic Accents
  gold500: '#F5A623',
  gold50: '#FEF3E1',
  gold700: '#B4780F',
  green600: '#2E8B4F',
  green50: '#E9F6EE',
  blue50: '#EAF2FF',
  blue600: '#3567B8',

  // Topic Thumbnail Backgrounds
  topicCode: '#121A2E',
  topicData: '#0E2233',
  topicDesign: '#171233',
  topicMarketing: '#2A1220',
  topicBiz: '#14241C',

  // Neutral Inks & Surfaces
  ink900: '#17171C',
  ink700: '#3F3F49',
  ink500: '#6E6E7A',
  ink300: '#A6A6B0',
  line200: '#ECECF1',
  line100: '#F3F3F6',
  bgSoft: '#F7F7F9',
  bgPage: '#E7E7EE',
  white: '#FFFFFF',
  unreadBg: '#FFFAFA',

  // Overlay & Social
  backdrop: 'rgba(10, 14, 23, 0.54)',
  googleRed: '#EA4335',
  facebookBlue: '#1877F2',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 30,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 8,
  md: 14,
  lg: 20,
  sheet: 22,
  pill: 999,
} as const;

export const FONT_FAMILY = {
  regular: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }),
  medium: Platform.select({
    ios: 'System',
    android: 'sans-serif-medium',
    default: 'System',
  }),
  bold: Platform.select({
    ios: 'System',
    android: 'sans-serif-medium',
    default: 'System',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
} as const;

export const TYPOGRAPHY = {
  heroTitle: { fontSize: 25, fontWeight: '800' as const, lineHeight: 32 },
  pageTitle: { fontSize: 21, fontWeight: '800' as const, lineHeight: 28 },
  h2: { fontSize: 19, fontWeight: '800' as const, lineHeight: 26 },
  sectionTitle: { fontSize: 17, fontWeight: '800' as const, lineHeight: 23 },
  cardTitle: { fontSize: 14.5, fontWeight: '800' as const, lineHeight: 20 },
  body: { fontSize: 14, fontWeight: '500' as const, lineHeight: 21 },
  bodySm: { fontSize: 13, fontWeight: '500' as const, lineHeight: 19 },
  caption: { fontSize: 12, fontWeight: '600' as const, lineHeight: 17 },
  micro: { fontSize: 11, fontWeight: '700' as const, lineHeight: 15 },
} as const;

export const SHADOWS: Record<'card' | 'float' | 'popover' | 'sheet', ViewStyle> = {
  card: {
    shadowColor: '#17171C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  float: {
    shadowColor: '#E5382E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 4,
  },
  popover: {
    shadowColor: '#14141E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },
  sheet: {
    shadowColor: '#0A0E17',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 18,
    elevation: 10,
  },
};
