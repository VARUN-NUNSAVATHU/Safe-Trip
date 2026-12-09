import { Platform } from 'react-native';

/**
 * Safe-Trip "SANDSTONE" Design System
 * Quiet luxury editorial travel & personal safety identity.
 * Core Brand Statement: "Travel with confidence."
 */
export const SANDSTONE = {
  cream: '#FFFDF9',
  porcelain: '#F6F2EB',
  warmIvory: '#FAF7F2',
  charcoal: '#30394A',
  charcoalDark: '#232A38',
  charcoalSoft: '#3D475B',
  coral: '#C98267',
  coralDark: '#B36B50',
  coralLight: '#DE9B82',
  coralSoft: '#FBF2EE',
  coralMuted: '#EED6CB',
  stone: '#EAE3D9',
  sand: '#D8C6B6',
  deepCharcoal: '#34363C',
  warmGrey: '#817B74',
  mutedText: '#9E968E',
  forest: '#47745D',
  forestSoft: '#EDF4F0',
  forestBorder: '#C8DDD2',
  amber: '#C58A3D',
  amberSoft: '#FCF5EA',
  amberBorder: '#EAD1AE',
  emergencyRed: '#C83F43',
  emergencyRedDark: '#A82E32',
  emergencySoft: '#FDF1F1',
  emergencyBorder: '#F2C5C6',
  white: '#FFFFFF',
};

export const COLORS = {
  // Primary Sandstone Design Tokens
  cream: SANDSTONE.cream,
  porcelain: SANDSTONE.porcelain,
  charcoal: SANDSTONE.charcoal,
  coral: SANDSTONE.coral,
  coralDark: SANDSTONE.coralDark,
  coralLight: SANDSTONE.coralLight,
  coralSoft: SANDSTONE.coralSoft,
  coralMuted: SANDSTONE.coralMuted,
  stone: SANDSTONE.stone,
  sand: SANDSTONE.sand,
  forest: SANDSTONE.forest,
  forestSoft: SANDSTONE.forestSoft,
  forestBorder: SANDSTONE.forestBorder,
  amber: SANDSTONE.amber,
  amberSoft: SANDSTONE.amberSoft,
  amberBorder: SANDSTONE.amberBorder,
  emergencyRed: SANDSTONE.emergencyRed,
  emergencyRedDark: SANDSTONE.emergencyRedDark,
  emergencySoft: SANDSTONE.emergencySoft,
  emergencyBorder: SANDSTONE.emergencyBorder,

  // Core Surfaces & Backgrounds
  bgPrimary: SANDSTONE.cream,
  bgSecondary: SANDSTONE.porcelain,
  bgSoftGreen: SANDSTONE.coralSoft,
  cardSurface: SANDSTONE.white,

  // Typography Tokens
  textPrimary: SANDSTONE.deepCharcoal,
  textSecondary: SANDSTONE.warmGrey,
  textMuted: SANDSTONE.mutedText,

  // Hairline & Structural Borders
  borderLight: SANDSTONE.sand,
  borderGreen: SANDSTONE.coralMuted,

  // Neutrals & Base
  white: SANDSTONE.white,
  grayLight: SANDSTONE.porcelain,
  grayCard: SANDSTONE.white,
  graySubtle: SANDSTONE.stone,
  grayBorder: SANDSTONE.sand,
  grayTextMuted: SANDSTONE.mutedText,
  grayTextSecondary: SANDSTONE.warmGrey,
  grayTextPrimary: SANDSTONE.deepCharcoal,

  // Unified Brand & Semantic Aliases
  brandGreen: SANDSTONE.coral,
  brandGreenDark: SANDSTONE.coralDark,
  brandGreenLight: SANDSTONE.coralLight,
  brandGreenSoft: SANDSTONE.coralSoft,
  brandGreenMuted: SANDSTONE.coralMuted,

  tealPrimary: SANDSTONE.coral,
  tealBright: SANDSTONE.coralLight,
  tealAccent: SANDSTONE.coral,
  tealSoft: SANDSTONE.coralSoft,
  tealMuted: SANDSTONE.coralMuted,

  navyDark: SANDSTONE.charcoalDark,
  navyPrimary: SANDSTONE.charcoal,
  navySurface: SANDSTONE.white,
  navyCard: SANDSTONE.charcoal,
  navyBorder: SANDSTONE.charcoalSoft,

  bluePrimary: SANDSTONE.charcoal,
  blueDark: SANDSTONE.charcoalDark,
  blueLight: SANDSTONE.charcoalSoft,
  blueSoft: SANDSTONE.stone,

  // Emergency / SOS & Caution
  warningOrange: SANDSTONE.emergencyRed,
  warningOrangeDark: SANDSTONE.emergencyRedDark,
  warningOrangeLight: SANDSTONE.amber,
  warningSoft: SANDSTONE.emergencySoft,
  warningBorder: SANDSTONE.emergencyBorder,
};

export const FONTS = {
  heading: Platform.select({
    web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    ios: 'System',
    default: 'sans-serif-medium',
  }),
  body: Platform.select({
    web: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    ios: 'System',
    default: 'sans-serif',
  }),
  mono: Platform.select({
    web: "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
    ios: 'Menlo',
    default: 'monospace',
  }),
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  full: 9999,
};

export const SHADOWS = {
  subtle: {
    shadowColor: '#30394A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  card: {
    shadowColor: '#30394A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 18,
    elevation: 3,
  },
  float: {
    shadowColor: '#30394A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 7,
  },
  glowCoral: {
    shadowColor: '#C98267',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 6,
  },
  glowCharcoal: {
    shadowColor: '#30394A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 22,
    elevation: 6,
  },
  glowGreen: {
    shadowColor: '#C98267',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.26,
    shadowRadius: 18,
    elevation: 6,
  },
  glowTeal: {
    shadowColor: '#C98267',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.26,
    shadowRadius: 18,
    elevation: 6,
  },
  glowOrange: {
    shadowColor: '#C83F43',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 6,
  },
};
