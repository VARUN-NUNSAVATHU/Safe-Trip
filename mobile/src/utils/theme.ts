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

export type ThemeColors = typeof COLORS;

export const LIGHT_COLORS: ThemeColors = COLORS;

/**
 * Refined Sandstone Night Palette (Decent Dark Mode)
 * Deep obsidian slate surfaces paired with warm ivory typography and vibrant Coral accents.
 */
export const DARK_SANDSTONE = {
  cream: '#1B2230',
  porcelain: '#121720',
  warmIvory: '#212A3B',
  charcoal: '#242E42',
  charcoalDark: '#0D1119',
  charcoalSoft: '#2E3A52',
  coral: '#E67B55',
  coralDark: '#C9603B',
  coralLight: '#F29A79',
  coralSoft: 'rgba(230, 123, 85, 0.16)',
  coralMuted: 'rgba(230, 123, 85, 0.36)',
  stone: '#232C3D',
  sand: '#2E394E',
  deepCharcoal: '#F5EFE6',
  warmGrey: '#B0A89F',
  mutedText: '#847D76',
  forest: '#5AA47E',
  forestSoft: 'rgba(90, 164, 126, 0.16)',
  forestBorder: 'rgba(90, 164, 126, 0.36)',
  amber: '#DBA04C',
  amberSoft: 'rgba(219, 160, 76, 0.16)',
  amberBorder: 'rgba(219, 160, 76, 0.36)',
  emergencyRed: '#E25256',
  emergencyRedDark: '#C93A3F',
  emergencySoft: 'rgba(226, 82, 86, 0.16)',
  emergencyBorder: 'rgba(226, 82, 86, 0.38)',
  white: '#1B2230',
};

export const DARK_COLORS: ThemeColors = {
  cream: DARK_SANDSTONE.cream,
  porcelain: DARK_SANDSTONE.porcelain,
  charcoal: DARK_SANDSTONE.charcoal,
  coral: DARK_SANDSTONE.coral,
  coralDark: DARK_SANDSTONE.coralDark,
  coralLight: DARK_SANDSTONE.coralLight,
  coralSoft: DARK_SANDSTONE.coralSoft,
  coralMuted: DARK_SANDSTONE.coralMuted,
  stone: DARK_SANDSTONE.stone,
  sand: DARK_SANDSTONE.sand,
  forest: DARK_SANDSTONE.forest,
  forestSoft: DARK_SANDSTONE.forestSoft,
  forestBorder: DARK_SANDSTONE.forestBorder,
  amber: DARK_SANDSTONE.amber,
  amberSoft: DARK_SANDSTONE.amberSoft,
  amberBorder: DARK_SANDSTONE.amberBorder,
  emergencyRed: DARK_SANDSTONE.emergencyRed,
  emergencyRedDark: DARK_SANDSTONE.emergencyRedDark,
  emergencySoft: DARK_SANDSTONE.emergencySoft,
  emergencyBorder: DARK_SANDSTONE.emergencyBorder,

  bgPrimary: DARK_SANDSTONE.cream,
  bgSecondary: DARK_SANDSTONE.porcelain,
  bgSoftGreen: DARK_SANDSTONE.coralSoft,
  cardSurface: DARK_SANDSTONE.cream,

  textPrimary: DARK_SANDSTONE.deepCharcoal,
  textSecondary: DARK_SANDSTONE.warmGrey,
  textMuted: DARK_SANDSTONE.mutedText,

  borderLight: DARK_SANDSTONE.sand,
  borderGreen: DARK_SANDSTONE.coralMuted,

  white: DARK_SANDSTONE.white,
  grayLight: DARK_SANDSTONE.porcelain,
  grayCard: DARK_SANDSTONE.cream,
  graySubtle: DARK_SANDSTONE.stone,
  grayBorder: DARK_SANDSTONE.sand,
  grayTextMuted: DARK_SANDSTONE.mutedText,
  grayTextSecondary: DARK_SANDSTONE.warmGrey,
  grayTextPrimary: DARK_SANDSTONE.deepCharcoal,

  brandGreen: DARK_SANDSTONE.coral,
  brandGreenDark: DARK_SANDSTONE.coralLight,
  brandGreenLight: DARK_SANDSTONE.coralLight,
  brandGreenSoft: DARK_SANDSTONE.coralSoft,
  brandGreenMuted: DARK_SANDSTONE.coralMuted,

  tealPrimary: DARK_SANDSTONE.coral,
  tealBright: DARK_SANDSTONE.coralLight,
  tealAccent: DARK_SANDSTONE.coral,
  tealSoft: DARK_SANDSTONE.coralSoft,
  tealMuted: DARK_SANDSTONE.coralMuted,

  navyDark: DARK_SANDSTONE.charcoalDark,
  navyPrimary: DARK_SANDSTONE.deepCharcoal,
  navySurface: DARK_SANDSTONE.cream,
  navyCard: DARK_SANDSTONE.charcoal,
  navyBorder: DARK_SANDSTONE.sand,

  bluePrimary: DARK_SANDSTONE.coralLight,
  blueDark: DARK_SANDSTONE.coral,
  blueLight: DARK_SANDSTONE.charcoalSoft,
  blueSoft: DARK_SANDSTONE.stone,

  warningOrange: DARK_SANDSTONE.emergencyRed,
  warningOrangeDark: DARK_SANDSTONE.coralLight,
  warningOrangeLight: DARK_SANDSTONE.amber,
  warningSoft: DARK_SANDSTONE.emergencySoft,
  warningBorder: DARK_SANDSTONE.emergencyBorder,
};

export const getThemeColors = (isDark: boolean): ThemeColors =>
  isDark ? DARK_COLORS : LIGHT_COLORS;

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
