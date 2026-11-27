export const Colors = {
  // Base oscuro "taller/automotriz"
  bg: '#1B1E24',
  surface: '#242932',
  surface2: '#22262E',
  line: '#333A45',
  lineStrong: '#3A414D',

  // Texto
  text: '#ECEFF1',
  textMuted: '#98A2AD',
  textDim: '#5C6672',

  // Acento ámbar industrial
  accent: '#F5A623',
  accentText: '#14161B',
  accentSoft: '#F5A62322',

  // Estados
  ok: '#7FB685',
  okSoft: '#7FB68522',
  warn: '#F5A623',
  warnSoft: '#F5A62322',
  danger: '#E0705A',
  dangerSoft: '#E0705A22',

  // Overlay
  overlay: 'rgba(27,30,36,0.85)',
};

export const Spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28,
};

export const Radii = {
  sm: 4, md: 6, lg: 8, xl: 12, round: 999,
};

export const Typography = {
  h1: { fontSize: 28, fontWeight: '400' as const, letterSpacing: 0.5 },
  h2: { fontSize: 22, fontWeight: '400' as const, letterSpacing: 0.3 },
  h3: { fontSize: 18, fontWeight: '500' as const },
  body: { fontSize: 14, lineHeight: 20 },
  bodySmall: { fontSize: 12, lineHeight: 18 },
  caption: { fontSize: 11, lineHeight: 16, letterSpacing: 0.5 },
  button: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1.6, textTransform: 'uppercase' as const },
  eyebrow: { fontSize: 9, fontWeight: '700' as const, letterSpacing: 2, textTransform: 'uppercase' as const },
};

export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  modal: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 10,
  },
};