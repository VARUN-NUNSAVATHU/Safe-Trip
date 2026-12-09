import { Platform } from 'react-native';

/**
 * Safe-Trip "SANDSTONE" Design System
 * Quiet luxury editorial travel & personal safety identity.
 * Core Brand Statement: "Travel with confidence."
 */
export const SANDSTONE = {
  cream: '#FFFFFF',
  porcelain: '#F4E8DC',
  warmIvory: '#FFF9F3',
  charcoal: '#283142',
  charcoalDark: '#1C222F',
  charcoalSoft: '#39455C',
  coral: '#DE6E48',
  coralDark: '#BF5330',
  coralLight: '#EC8D6B',
  coralSoft: '#FDE9DE',
  coralMuted: '#F1C1AB',
  stone: '#E8DACD',
  sand: '#D4BFB0',
  deepCharcoal: '#1E232C',
  warmGrey: '#5A524C',
  mutedText: '#7A7068',
  forest: '#2E7253',
  forestSoft: '#E2F2EA',
  forestBorder: '#B1D7C3',
  amber: '#C47D27',
  amberSoft: '#FDF2E0',
  amberBorder: '#EBC999',
  emergencyRed: '#D4383D',
  emergencyRedDark: '#AE2327',
  emergencySoft: '#FDEAEA',
  emergencyBorder: '#F2B8BA',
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
    shadowColor: '#283142',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  card: {
    shadowColor: '#283142',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.11,
    shadowRadius: 20,
    elevation: 4,
  },
  float: {
    shadowColor: '#283142',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 30,
    elevation: 8,
  },
  glowCoral: {
    shadowColor: '#DE6E48',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 18,
    elevation: 6,
  },
  glowCharcoal: {
    shadowColor: '#1C222F',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 7,
  },
  glowGreen: {
    shadowColor: '#DE6E48',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 6,
  },
  glowTeal: {
    shadowColor: '#DE6E48',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 6,
  },
  glowOrange: {
    shadowColor: '#D4383D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 18,
    elevation: 6,
  },
};
