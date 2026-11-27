/**
 * Catálogo de repuestos — mercado peruano.
 *
 * Permite completar AUTOMÁTICAMENTE:
 *  - intervalo en km y meses de cada pieza
 *  - categoría de mantenimiento
 *  - km estimado del próximo cambio (installKm + intervalKm)
 */

import { MaintenanceCategory } from '../types';

export interface PartDefinition {
  /** Coincidencia: texto normalizado del nombre comercial */
  match: string[];
  /** Nombre canónico mostrado en la app */
  label: string;
  category: MaintenanceCategory;
  /** Vida útil en km (condición normal) */
  intervalKm: number;
  /** Vida útil en meses */
  intervalMonths: number;
  /** Vida útil en uso severo (taxi, delivery, carga) */
  severeIntervalKm?: number;
  severeIntervalMonths?: number;
  /** Marcas populares en Perú */
  brands?: string[];
  notes?: string;
}

export const PARTS_CATALOG: PartDefinition[] = [
  // ─── Lubricantes y filtros ───────────────────────────────────────────────
  {
    match: ['aceite', 'oil', 'lubricante'],
    label: 'Aceite de motor',
    category: 'aceite',
    intervalKm: 5000,
    intervalMonths: 6,
    severeIntervalKm: 3000,
    severeIntervalMonths: 4,
    brands: ['Mobil', 'Castrol', 'Shell', 'Petronas', 'Chevron', 'Toyota', 'Honda'],
    notes: 'Verificar viscosidad (5W-30, 0W-20) y norma API SP/ACEA según motor.',
  },
  {
    match: ['filtro aceite', 'filtro de aceite', 'oil filter'],
    label: 'Filtro de aceite',
    category: 'filtro_aceite',
    intervalKm: 5000,
    intervalMonths: 6,
    severeIntervalKm: 3000,
    severeIntervalMonths: 4,
    brands: ['Mann', 'Bosch', 'Toyota', 'Honda', 'Wix', 'Fram', 'Filtron'],
  },
  {
    match: ['filtro aire', 'air filter'],
    label: 'Filtro de aire',
    category: 'filtro_aire',
    intervalKm: 15000,
    intervalMonths: 12,
    severeIntervalKm: 10000,
    severeIntervalMonths: 8,
    brands: ['Mann', 'Bosch', 'K&N', 'Toyota', 'Honda'],
  },
  {
    match: ['filtro cabina', 'filtro habitacle', 'filtro polen', 'cabin filter', 'filtro aire habitaculo'],
    label: 'Filtro de cabina',
    category: 'filtro_cabina',
    intervalKm: 15000,
    intervalMonths: 12,
    severeIntervalKm: 10000,
    severeIntervalMonths: 8,
    brands: ['Mann', 'Bosch', 'Filtron'],
  },
  {
    match: ['filtro combustible', 'fuel filter'],
    label: 'Filtro de combustible',
    category: 'filtro_combustible',
    intervalKm: 40000,
    intervalMonths: 48,
    brands: ['Bosch', 'Mann', 'Toyota'],
  },
  {
    match: ['filtro carbon', 'filtro carbón', 'filtro aire carbon', 'carbon filter'],
    label: 'Filtro de aire (carbón)',
    category: 'filtro_aire_carbon',
    intervalKm: 20000,
    intervalMonths: 12,
    severeIntervalKm: 15000,
    severeIntervalMonths: 9,
    brands: ['Mann', 'Bosch', 'Filtron'],
    notes: 'Filtro de carbón activado: clave en vehículos a gas natural (GNV).',
  },

  // ─── Frenos ──────────────────────────────────────────────────────────────
  {
    match: ['pastilla', 'pastillas', 'pad', 'pads', 'balata'],
    label: 'Pastillas de freno',
    category: 'pastillas_freno_del',
    intervalKm: 30000,
    intervalMonths: 24,
    severeIntervalKm: 18000,
    severeIntervalMonths: 12,
    brands: ['Bosch', 'Akebono', 'TRW', 'Brembo', 'ATE', 'Textar'],
    notes: 'Revisar grosor mínimo y ruido en el frenado.',
  },
  {
    match: ['pastilla trasera', 'pastillas traseras', 'pastilla freno trasera'],
    label: 'Pastillas de freno traseras',
    category: 'pastillas_freno_tras',
    intervalKm: 50000,
    intervalMonths: 36,
    severeIntervalKm: 30000,
    severeIntervalMonths: 24,
    brands: ['Bosch', 'Akebono', 'TRW', 'Brembo'],
  },
  {
    match: ['disco', 'discos', 'disc rotor', 'rotor'],
    label: 'Discos de freno',
    category: 'discos_freno_del',
    intervalKm: 60000,
    intervalMonths: 48,
    severeIntervalKm: 40000,
    severeIntervalMonths: 30,
    brands: ['Brembo', 'Bendix', 'Bosch', 'ATE'],
  },
  {
    match: ['disco trasero', 'discos traseros', 'disco freno trasero'],
    label: 'Discos de freno traseros',
    category: 'discos_freno_tras',
    intervalKm: 60000,
    intervalMonths: 48,
    brands: ['Brembo', 'Bendix', 'Bosch'],
  },
  {
    match: ['liquido freno', 'liquido de frenos', 'dot 3', 'dot 4', 'brake fluid'],
    label: 'Líquido de frenos',
    category: 'liquido_frenos',
    intervalKm: 40000,
    intervalMonths: 24,
    brands: ['Bosch', 'Castrol', 'Valvoline', 'ATE'],
    notes: 'DOT 3 o DOT 4 según el manual del vehículo. Absorbe humedad.',
  },
  {
    match: ['cilindro de freno', 'cilindro maestro', 'master cylinder'],
    label: 'Cilindro de freno maestro',
    category: 'liquido_frenos',
    intervalKm: 80000,
    intervalMonths: 60,
    brands: ['Bosch', 'ATE'],
  },
  {
    match: ['freno de estacionamiento', 'freno de estacionamiento', 'cable de freno de estacionamiento', 'handbrake'],
    label: 'Freno de estacionamiento',
    category: 'frenos_estacionamiento',
    intervalKm: 60000,
    intervalMonths: 36,
    severeIntervalKm: 40000,
    severeIntervalMonths: 24,
  },
  {
    match: ['cable de freno', 'cable freno'],
    label: 'Cables de freno',
    category: 'frenos_estacionamiento',
    intervalKm: 80000,
    intervalMonths: 60,
  },

  // ─── Motor ───────────────────────────────────────────────────────────────
  {
    match: ['bujia', 'bujias', 'spark plug'],
    label: 'Bujías',
    category: 'bujias',
    intervalKm: 100000,
    intervalMonths: 60,
    severeIntervalKm: 60000,
    severeIntervalMonths: 36,
    brands: ['Denso', 'NGK', 'Brisk', 'Champion'],
  },
  {
    match: ['correa distribucion', 'correa de distribucion', 'belt'],
    label: 'Correa de distribución',
    category: 'correa_distribucion',
    intervalKm: 120000,
    intervalMonths: 72,
    severeIntervalKm: 90000,
    severeIntervalMonths: 54,
    brands: ['Gates', 'Dayco', 'Contitech'],
    notes: 'Revisar si usa correa o cadena. Un reemplazo tardío es crítico.',
  },
  {
    match: ['correa accesorios', 'correa auxiliar', 'serpentine', 'correa de accesorios'],
    label: 'Correa de accesorios',
    category: 'correa_accesorios',
    intervalKm: 80000,
    intervalMonths: 60,
    severeIntervalKm: 60000,
    severeIntervalMonths: 48,
    brands: ['Gates', 'Dayco', 'Contitech'],
  },
  {
    match: ['refrigerante', 'anticongelante', 'coolant', 'antifreeze'],
    label: 'Refrigerante / Anticongelante',
    category: 'refrigerante',
    intervalKm: 80000,
    intervalMonths: 48,
    brands: ['Toyota', 'Honda', 'Prestone', 'Castrol', 'Peak'],
    notes: 'Usar el color y especificación OEM (Toyota Long Life, Honda Type 2, etc.).',
  },
  {
    match: ['bateria', 'batería', 'battery'],
    label: 'Batería',
    category: 'bateria',
    intervalKm: 60000,
    intervalMonths: 48,
    brands: ['Yuasa', 'Exide', 'Bosch', 'Varta', 'Panasonic', 'Century'],
  },
  {
    match: ['amortiguador', 'amortiguadores', 'shock'],
    label: 'Amortiguadores',
    category: 'amortiguadores',
    intervalKm: 80000,
    intervalMonths: 60,
    brands: ['KYB', 'Monroe', 'Bilstein', 'Tokico'],
  },
  {
    match: ['aceite transmision', 'aceite de transmision', 'transmision'],
    label: 'Aceite de transmisión',
    category: 'transmision',
    intervalKm: 60000,
    intervalMonths: 48,
    brands: ['Mobil', 'Castrol', 'Toyota', 'Honda'],
  },

  // ─── Alineación y neumáticos ─────────────────────────────────────────────
  {
    match: ['alineacion', 'alineación', 'balanceo', 'alignment', 'rotacion de neumaticos'],
    label: 'Alineación y balanceo',
    category: 'alineacion_balanceo',
    intervalKm: 20000,
    intervalMonths: 12,
    severeIntervalKm: 12000,
    severeIntervalMonths: 8,
    notes: 'Recomendado cada 20,000 km o 1 año, y siempre antes de rotar neumáticos.',
  },
  {
    match: ['neumatico', 'neumático', 'neumaticos', 'tire', 'llanta'],
    label: 'Neumáticos',
    category: 'otros',
    intervalKm: 50000,
    intervalMonths: 48,
    brands: ['Michelin', 'Bridgestone', 'Pirelli', 'Continental', 'Goodyear', 'Maxxis'],
    notes: 'Rotar cada 10,000 km. Profundidad mínima legal: 1.6 mm.',
  },
  {
    match: ['manguera radiador', 'manguera'],
    label: 'Manguera de radiador',
    category: 'otros',
    intervalKm: 80000,
    intervalMonths: 60,
  },
  {
    match: ['filtro de aire habitaculo', 'filtro habitaculo'],
    label: 'Filtro de habitáculo',
    category: 'filtro_cabina',
    intervalKm: 15000,
    intervalMonths: 12,
  },
];

// ============================================================================
// MATCHING INTELIGENTE
// ============================================================================

export function normalizeText(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Busca la definición de un repuesto a partir de su nombre comercial.
 * Devuelve null si no hay coincidencia (el usuario define el intervalo manual).
 */
export function matchPartDefinition(commercialName: string): PartDefinition | null {
  const name = normalizeText(commercialName);
  if (!name) return null;

  let best: { def: PartDefinition; score: number } | null = null;

  for (const def of PARTS_CATALOG) {
    for (const alias of def.match) {
      const a = normalizeText(alias);
      if (!a) continue;

      let score = 0;
      if (name === a) score = 100;
      else if (name.includes(a)) score = 70 + a.length;
      else if (a.includes(name) && name.length >= 4) score = 50;

      if (score > 0 && (!best || score > best.score)) {
        best = { def, score };
      }
    }
  }

  return best?.def ?? null;
}

export interface AutoPartResult {
  matched: boolean;
  definition?: PartDefinition;
  category?: MaintenanceCategory;
  intervalKm?: number;
  intervalMonths?: number;
  nextKm?: number;
  nextDate?: number;
  suggestedBrand?: string;
  notes?: string;
}

/**
 * Calcula automáticamente el km y fecha del próximo cambio.
 * Si reconoce la pieza → usa el intervalo del catálogo.
 * Si no → devuelve null para que la UI pida el intervalo.
 */
export function autoCompletePart(
  commercialName: string,
  installKm: number,
  installDate: number,
  severe = false
): AutoPartResult {
  const def = matchPartDefinition(commercialName);

  if (!def) {
    return { matched: false };
  }

  const intervalKm = severe ? def.severeIntervalKm ?? def.intervalKm : def.intervalKm;
  const intervalMonths = severe ? def.severeIntervalMonths ?? def.intervalMonths : def.intervalMonths;

  return {
    matched: true,
    definition: def,
    category: def.category,
    intervalKm,
    intervalMonths,
    nextKm: installKm + intervalKm,
    nextDate: installDate + intervalMonths * 30 * 24 * 60 * 60 * 1000,
    suggestedBrand: def.brands?.[0],
    notes: def.notes,
  };
}

/** Sugerencias para autocompletado mientras el usuario escribe */
export function suggestParts(query: string, limit = 6): PartDefinition[] {
  const q = normalizeText(query);
  if (!q) return PARTS_CATALOG.slice(0, limit);

  const scored = PARTS_CATALOG
    .map(def => {
      let score = 0;
      for (const alias of def.match) {
        const a = normalizeText(alias);
        if (a.includes(q) || q.includes(a)) score = Math.max(score, 60 + a.length);
      }
      if (normalizeText(def.label).includes(q)) score = Math.max(score, 80);
      return { def, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(x => x.def);
}

/** Intervalos por defecto (usado al crear tarea de mantenimiento manualmente) */
export function defaultIntervalFor(category: MaintenanceCategory): { km: number; months: number } {
  const found = PARTS_CATALOG.find(d => d.category === category);
  if (found) return { km: found.intervalKm, months: found.intervalMonths };

  const fallbacks: Record<string, { km: number; months: number }> = {
    aceite: { km: 5000, months: 6 },
    filtro_aceite: { km: 5000, months: 6 },
    filtro_aire: { km: 15000, months: 12 },
    filtro_cabina: { km: 15000, months: 12 },
    filtro_combustible: { km: 40000, months: 48 },
    pastillas_freno_del: { km: 30000, months: 24 },
    pastillas_freno_tras: { km: 50000, months: 36 },
    discos_freno_del: { km: 60000, months: 48 },
    discos_freno_tras: { km: 60000, months: 48 },
    liquido_frenos: { km: 40000, months: 24 },
    refrigerante: { km: 80000, months: 48 },
    correa_distribucion: { km: 120000, months: 72 },
    correa_accesorios: { km: 80000, months: 60 },
    bujias: { km: 100000, months: 60 },
    bateria: { km: 60000, months: 48 },
    amortiguadores: { km: 80000, months: 60 },
    alineacion_balanceo: { km: 20000, months: 12 },
    transmision: { km: 60000, months: 48 },
    frenos_estacionamiento: { km: 60000, months: 36 },
    filtro_aire_carbon: { km: 20000, months: 12 },
  };
  return fallbacks[category] || { km: 10000, months: 12 };
}

/** Categorías ordenadas con su intervalo por defecto (para el selector) */
export function categoryIntervals(): { category: MaintenanceCategory; km: number; months: number }[] {
  return Object.keys(defaultIntervalForMap()).map((category) => {
    const { km, months } = defaultIntervalFor(category as MaintenanceCategory);
    return { category: category as MaintenanceCategory, km, months };
  });
}

function defaultIntervalForMap(): Record<MaintenanceCategory, true> {
  return {
    aceite: true,
    filtro_aceite: true,
    filtro_aire: true,
    filtro_combustible: true,
    filtro_cabina: true,
    pastillas_freno_del: true,
    pastillas_freno_tras: true,
    discos_freno_del: true,
    discos_freno_tras: true,
    liquido_frenos: true,
    refrigerante: true,
    correa_distribucion: true,
    correa_accesorios: true,
    bujias: true,
    bateria: true,
    amortiguadores: true,
    alineacion_balanceo: true,
    transmision: true,
    frenos_estacionamiento: true,
    filtro_aire_carbon: true,
    otros: true,
  };
}
