export { Typography, Fonts } from './typography';

/**
 * Paleta oficial Torko
 * Fondo #121417 · Superficies #1E2227 · Acento naranja #FF6B1A
 */
export const Colors = {
  // Base oscuro
  bg: '#121417',
  surface: '#1E2227',
  surface2: '#1A1D22',
  surface3: '#262B31',
  line: '#2E343B',
  lineStrong: '#3A414A',

  // Texto
  text: '#F2F2F2',
  textMuted: '#9AA0A6',
  textDim: '#6B7076',

  // Acento naranja Torko
  accent: '#FF6B1A',
  accentText: '#121417',
  accentSoft: '#FF6B1A22',
  accentGlow: '#FF6B1A33',

  // Estados de repuestos
  ok: '#2ECC71',        // al día
  okSoft: '#2ECC7122',
  warn: '#FFD600',      // próximo a cambiar
  warnSoft: '#FFD60022',
  danger: '#E53935',    // vencido
  dangerSoft: '#E5393522',
  info: '#5B9BD5',
  infoSoft: '#5B9BD522',

  // Overlay
  overlay: 'rgba(18,20,23,0.9)',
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
    shadowColor: '#FF6B1A',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
};
