export { Typography, Fonts } from './typography';

export const Colors = {
  // Base oscuro "taller/automotriz"
  bg: '#161920',
  surface: '#21252E',
  surface2: '#1C2029',
  surface3: '#2A2F3A',
  line: '#343B47',
  lineStrong: '#414957',

  // Texto
  text: '#F0F3F7',
  textMuted: '#9AA5B4',
  textDim: '#616B7A',

  // Acento ámbar industrial
  accent: '#F5A623',
  accentText: '#14161B',
  accentSoft: '#F5A62322',
  accentGlow: '#F5A62333',

  // Estados
  ok: '#6FC287',
  okSoft: '#6FC28722',
  warn: '#F5A623',
  warnSoft: '#F5A62322',
  danger: '#E86F5A',
  dangerSoft: '#E86F5A22',
  info: '#5B9BD5',
  infoSoft: '#5B9BD522',

  // Overlay
  overlay: 'rgba(22,25,32,0.9)',
};

export const Spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28,
};

export const Radii = {
  sm: 4, md: 6, lg: 8, xl: 12, round: 999,
};

export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  modal: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  glow: {
    shadowColor: '#F5A623',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
};
