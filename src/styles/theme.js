/**
 * DESIGN TOKENS - FlowStars Visual System
 *
 * Palette & typography from the visual design spec.
 * Import this wherever you need consistent values.
 */

export const colors = {
  // Background layers
  bg: '#1F1F1F',
  ambientTeal: 'rgba(4, 82, 77, 0.10)',

  // Star colors — warm / high pitch
  coral: '#FF6547',
  orange: '#FBA23B',

  // Star colors — cool / low pitch
  purple: '#7538B9',
  lavender: '#E9D4F8',

  // Emotional intensity
  maroon: '#731B2F',

  // Accent
  pink: '#FBA6E9',

  // UI
  teal: '#04524D',
  white: '#FFFFFF',
  textBody: 'rgba(255, 255, 255, 0.80)',
  textMuted: 'rgba(233, 212, 248, 0.50)',
};

export const fonts = {
  primary: "'Figtree', sans-serif",
  accent: "'EB Garamond', 'Adobe Garamond Pro', Georgia, serif",
};

export const typography = {
  headline: {
    fontFamily: fonts.accent,
    fontWeight: 600,
    desktopSize: '42px',
    mobileSize: '28px',
  },
  uiLabel: {
    fontFamily: fonts.primary,
    fontWeight: 500,
    fontSize: '11px',
    textTransform: 'uppercase',
    letterSpacing: '3px',
  },
  input: {
    fontFamily: fonts.primary,
    fontWeight: 400,
    fontSize: '16px',
  },
  button: {
    fontFamily: fonts.primary,
    fontWeight: 500,
    fontSize: '14px',
  },
  message: {
    fontFamily: fonts.primary,
    fontWeight: 400,
    fontSize: '18px',
    lineHeight: 1.6,
  },
  sender: {
    fontFamily: fonts.accent,
    fontWeight: 400,
    fontStyle: 'italic',
    fontSize: '14px',
  },
  tag: {
    fontFamily: fonts.accent,
    fontVariant: 'small-caps',
    fontSize: '12px',
    letterSpacing: '2px',
  },
};

export default { colors, fonts, typography };
