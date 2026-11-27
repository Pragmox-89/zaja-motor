/**
 * Tipografía — Zaja Motor
 * Fuente Inter (legible, técnica, moderna). Pesos bold para jerarquía clara.
 */

export const Fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extraBold: 'Inter_800ExtraBold',
};

export const Typography = {
  // Títulos — bold para lectura inmediata
  display: { fontFamily: Fonts.extraBold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  h1: { fontFamily: Fonts.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  h2: { fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  h3: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  h4: { fontFamily: Fonts.semiBold, fontSize: 15, lineHeight: 20, letterSpacing: -0.1 },

  // Cuerpo — medium para lectura cómoda
  body: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 21 },
  bodyBold: { fontFamily: Fonts.semiBold, fontSize: 14, lineHeight: 21 },
  bodySmall: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 18 },
  bodySmallBold: { fontFamily: Fonts.semiBold, fontSize: 12, lineHeight: 18 },

  // Etiquetas
  caption: { fontFamily: Fonts.medium, fontSize: 11, lineHeight: 16, letterSpacing: 0.3 },
  captionBold: { fontFamily: Fonts.bold, fontSize: 11, lineHeight: 16, letterSpacing: 0.3 },

  // Números grandes (kilometraje)
  metric: { fontFamily: Fonts.extraBold, fontSize: 26, lineHeight: 30, letterSpacing: -0.8 },
  metricSmall: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 20, letterSpacing: -0.3 },

  // Botones — bold + mayúsculas
  button: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase' as const,
  },

  // Eyebrow / kicker
  eyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 9.5,
    letterSpacing: 2,
    textTransform: 'uppercase' as const,
  },

  // Tablas / datos técnicos
  mono: { fontFamily: Fonts.semiBold, fontSize: 13, lineHeight: 19, letterSpacing: 0.6 },
};
