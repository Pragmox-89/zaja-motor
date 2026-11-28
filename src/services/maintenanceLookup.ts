/**
 * Servicio de búsqueda de intervalos de mantenimiento.
 *
 * Estrategia "online-first":
 *  1. Si hay internet → consulta la fuente configurada (proveedor de schedules)
 *     y/o enriquece con specs reales del vehículo (NHTSA).
 *  2. El motor y combustible detectados online AFINAN los intervalos del
 *     catálogo curado (diésel, híbrido, eléctrico, turbo, uso severo).
 *  3. Si no hay internet → usa el catálogo curado local (offline-first).
 *
 * El resultado se cachea por vehículo para que la app funcione sin señal.
 */

import {
  MaintenanceRule,
  MaintenanceLookupResult,
  MaintenanceCategory,
  Vehicle,
  UsageType,
} from '../types';
import { fetchMaintenanceScheduleOnline, fetchVehicleSpec, VehicleSpec } from './apiClient';

// ============================================================================
// CATÁLOGO CURADO (base local, siempre disponible)
// ============================================================================

const BASE_RULES: MaintenanceRule[] = [
  {
    category: 'aceite',
    name: 'Cambio de aceite de motor',
    commercialNames: ['Aceite 5W-30', 'Aceite 0W-20', 'Aceite sintético', 'Aceite semisintético', 'Aceite 10W-40', 'Aceite 5W-40', 'Aceite mineral'],
    intervalKm: 5000,
    intervalMonths: 6,
    severeIntervalKm: 5000,
    severeIntervalMonths: 4,
    description: 'Rango: 5,000–10,000 km según viscosidad y manejo.',
    origin: 'catalogo',
  },
  {
    category: 'filtro_aceite',
    name: 'Cambio de filtro de aceite',
    commercialNames: ['Filtro de aceite', 'Filtro aceite', 'Oil filter', 'Filtro aceite Toyota', 'Filtro aceite Honda'],
    intervalKm: 5000,
    intervalMonths: 6,
    severeIntervalKm: 5000,
    severeIntervalMonths: 4,
    description: 'Se reemplaza junto con el aceite.',
    origin: 'catalogo',
  },
  {
    category: 'filtro_aire',
    name: 'Cambio de filtro de aire',
    commercialNames: ['Filtro de aire', 'Filtro aire', 'Air filter', 'Filtro aire Toyota'],
    intervalKm: 10000,
    intervalMonths: 12,
    severeIntervalKm: 7000,
    severeIntervalMonths: 8,
    description: 'Revisar también el filtro de aire de cabina al mismo tiempo.',
    origin: 'catalogo',
  },
  {
    category: 'filtro_cabina',
    name: 'Cambio de filtro de cabina',
    commercialNames: ['Filtro de cabina', 'Filtro habitaculo', 'Filtro polen', 'Cabin filter'],
    intervalKm: 10000,
    intervalMonths: 12,
    severeIntervalKm: 7000,
    severeIntervalMonths: 8,
    origin: 'catalogo',
  },
  {
    category: 'filtro_combustible',
    name: 'Cambio de filtro de combustible',
    commercialNames: ['Filtro de combustible', 'Filtro gasolina', 'Filtro combustible', 'Fuel filter', 'Filtro diesel'],
    intervalKm: 20000,
    intervalMonths: 24,
    severeIntervalKm: 15000,
    severeIntervalMonths: 18,
    origin: 'catalogo',
  },
  {
    category: 'pastillas_freno_del',
    name: 'Cambio de pastillas de freno delanteras',
    commercialNames: ['Pastillas de freno', 'Pastilla freno', 'Balata', 'Pads', 'Pastillas Bosch', 'Pastillas Akebono', 'Pastillas TRW'],
    intervalKm: 30000,
    intervalMonths: 24,
    severeIntervalKm: 15000,
    severeIntervalMonths: 12,
    description: 'Rango: 30,000–50,000 km. Revisar grosor mínimo y ruido de frenado.',
    origin: 'catalogo',
  },
  {
    category: 'pastillas_freno_tras',
    name: 'Cambio de pastillas de freno posteriores',
    commercialNames: ['Pastillas de freno traseras', 'Pastillas posteriores', 'Pastilla freno trasera'],
    intervalKm: 40000,
    intervalMonths: 36,
    severeIntervalKm: 20000,
    severeIntervalMonths: 18,
    origin: 'catalogo',
  },
  {
    category: 'discos_freno_del',
    name: 'Cambio de discos de freno delanteros',
    commercialNames: ['Discos de freno', 'Disco de freno', 'Rotor', 'Discos Brembo'],
    intervalKm: 60000,
    intervalMonths: 48,
    severeIntervalKm: 35000,
    severeIntervalMonths: 30,
    origin: 'catalogo',
  },
  {
    category: 'discos_freno_tras',
    name: 'Cambio de discos de freno posteriores',
    commercialNames: ['Discos de freno traseros', 'Discos posteriores', 'Disco trasero'],
    intervalKm: 80000,
    intervalMonths: 60,
    severeIntervalKm: 45000,
    severeIntervalMonths: 36,
    origin: 'catalogo',
  },
  {
    category: 'zapatas_tambor',
    name: 'Cambio de zapatas de freno',
    commercialNames: ['Zapatas', 'Tambores', 'Campanas', 'Brake shoe'],
    intervalKm: 50000,
    intervalMonths: 36,
    severeIntervalKm: 25000,
    severeIntervalMonths: 18,
    origin: 'catalogo',
  },
  {
    category: 'liquido_frenos',
    name: 'Cambio de líquido de frenos',
    commercialNames: ['Líquido de frenos', 'DOT 3', 'DOT 4', 'Brake fluid'],
    intervalKm: 30000,
    intervalMonths: 24,
    severeIntervalKm: 25000,
    severeIntervalMonths: 18,
    description: 'DOT 3 o DOT 4 según el manual. Absorbe humedad: cambiar también por tiempo.',
    origin: 'catalogo',
  },
  {
    category: 'refrigerante',
    name: 'Cambio de refrigerante / anticongelante',
    commercialNames: ['Refrigerante', 'Anticongelante', 'Coolant', 'Toyota Long Life', 'Honda Type 2'],
    intervalKm: 40000,
    intervalMonths: 24,
    severeIntervalKm: 30000,
    severeIntervalMonths: 18,
    description: 'Rango: 40,000–60,000 km. Usar el color y especificación OEM.',
    origin: 'catalogo',
  },
  {
    category: 'correa_distribucion',
    name: 'Cambio de correa de distribución',
    commercialNames: ['Correa de distribución', 'Faja de distribución', 'Correa distribucion', 'Timing belt'],
    intervalKm: 60000,
    intervalMonths: 48,
    severeIntervalKm: 50000,
    severeIntervalMonths: 36,
    description: 'Rango: 60,000–100,000 km. Un reemplazo tardío destruye el motor.',
    origin: 'catalogo',
  },
  {
    category: 'correa_accesorios',
    name: 'Cambio de correa de accesorios',
    commercialNames: ['Correa de accesorios', 'Faja auxiliar', 'Correa auxiliar', 'Serpentine'],
    intervalKm: 40000,
    intervalMonths: 36,
    severeIntervalKm: 30000,
    severeIntervalMonths: 24,
    origin: 'catalogo',
  },
  {
    category: 'bujias',
    name: 'Cambio de bujías',
    commercialNames: ['Bujías', 'Bujia', 'Spark plug', 'Bujías Denso', 'Bujías NGK'],
    intervalKm: 20000,
    intervalMonths: 24,
    severeIntervalKm: 15000,
    severeIntervalMonths: 18,
    description: 'Rango: 20,000–60,000 km según tipo (cobre, platino, iridio).',
    origin: 'catalogo',
  },
  {
    category: 'bateria',
    name: 'Revisión y cambio de batería',
    commercialNames: ['Batería', 'Bateria', 'Battery', 'Acumulador'],
    intervalKm: 40000,
    intervalMonths: 30,
    severeIntervalKm: 30000,
    severeIntervalMonths: 24,
    origin: 'catalogo',
  },
  {
    category: 'amortiguadores',
    name: 'Revisión de amortiguadores',
    commercialNames: ['Amortiguadores', 'Amortiguador', 'Shocks'],
    intervalKm: 60000,
    intervalMonths: 48,
    severeIntervalKm: 40000,
    severeIntervalMonths: 30,
    description: 'Delanteros 60,000–100,000 · posteriores 70,000–110,000 km.',
    origin: 'catalogo',
  },
  {
    category: 'suspension_direccion',
    name: 'Revisión de suspensión y dirección',
    commercialNames: ['Rótulas', 'Rotulas', 'Terminales', 'Trapecios', 'Bujes', 'Muñones', 'Horquillas', 'Bieletas', 'Axiales'],
    intervalKm: 60000,
    intervalMonths: 48,
    severeIntervalKm: 30000,
    severeIntervalMonths: 24,
    description: 'Rótulas y terminales: 60,000–100,000 km. Con juego o golpeteo, reemplazar.',
    origin: 'catalogo',
  },
  {
    category: 'alineacion_balanceo',
    name: 'Alineación y balanceo',
    commercialNames: ['Alineación', 'Balanceo', 'Alineacion', 'Enfilado'],
    intervalKm: 20000,
    intervalMonths: 12,
    severeIntervalKm: 10000,
    severeIntervalMonths: 6,
    description: 'Obligatorio tras cambiar rótulas o terminales.',
    origin: 'catalogo',
  },
  {
    category: 'transmision',
    name: 'Cambio de aceite de caja / transmisión',
    commercialNames: ['Aceite de transmisión', 'Aceite de caja', 'ATF', 'Aceite transmision'],
    intervalKm: 40000,
    intervalMonths: 36,
    severeIntervalKm: 30000,
    severeIntervalMonths: 24,
    origin: 'catalogo',
  },
  {
    category: 'embrague',
    name: 'Revisión de embrague (clutch)',
    commercialNames: ['Kit de clutch', 'Disco de clutch', 'Prensa', 'Collarín', 'Kit de embrague'],
    intervalKm: 80000,
    intervalMonths: 60,
    severeIntervalKm: 40000,
    severeIntervalMonths: 36,
    description: 'Rango: 80,000–150,000 km particular; taxi/delivery baja a 40,000–90,000.',
    origin: 'catalogo',
  },
  {
    category: 'refrigeracion',
    name: 'Revisión de bomba de agua y refrigeración',
    commercialNames: ['Bomba de agua', 'Termostato', 'Radiador', 'Electroventilador'],
    intervalKm: 60000,
    intervalMonths: 48,
    severeIntervalKm: 40000,
    severeIntervalMonths: 30,
    description: 'Bomba de agua y termostato: 60,000–100,000 km. Verificar fugas y juego.',
    origin: 'catalogo',
  },
  {
    category: 'electrico',
    name: 'Revisión del sistema eléctrico',
    commercialNames: ['Alternador', 'Arrancador', 'Bobinas', 'Inyectores', 'Sensor O2', 'Sensor MAF'],
    intervalKm: 80000,
    intervalMonths: 48,
    severeIntervalKm: 50000,
    severeIntervalMonths: 30,
    description: 'Alternador 120,000–200,000 · arrancador 100,000–180,000 km. Revisar carga y códigos.',
    origin: 'catalogo',
  },
  {
    category: 'hidraulico',
    name: 'Cambio de aceite hidráulico',
    commercialNames: ['Aceite hidráulico', 'Líquido hidráulico', 'Bomba hidráulica'],
    intervalKm: 60000,
    intervalMonths: 24,
    severeIntervalKm: 40000,
    severeIntervalMonths: 18,
    origin: 'catalogo',
  },
  {
    category: 'frenos_estacionamiento',
    name: 'Ajuste de freno de estacionamiento',
    commercialNames: ['Freno de estacionamiento', 'Cable de freno de mano', 'Handbrake'],
    intervalKm: 80000,
    intervalMonths: 48,
    severeIntervalKm: 50000,
    severeIntervalMonths: 36,
    origin: 'catalogo',
  },
];

/** Reglas adicionales para vehículos eléctricos / híbridos */
const EV_RULES: MaintenanceRule[] = [
  {
    category: 'frenos_estacionamiento',
    name: 'Revisión de freno de estacionamiento (eléctrico)',
    commercialNames: ['Freno de estacionamiento'],
    intervalKm: 40000,
    intervalMonths: 24,
    description: 'En vehículos eléctricos el freno mecánico se usa poco: revisar annually.',
    origin: 'ajuste-tec',
  },
  {
    category: 'amortiguadores',
    name: 'Revisión de amortiguadores (eléctrico)',
    commercialNames: ['Amortiguadores'],
    intervalKm: 60000,
    intervalMonths: 48,
    description: 'El regenerative braking reduce el desgaste, pero las suspensiones siguen trabajando.',
    origin: 'ajuste-tec',
  },
];

// ============================================================================
// HELPERS
// ============================================================================

export function normalizeKey(str: string) {
  return str.toLowerCase().trim().replace(/\s+/g, '');
}

export function makeVehicleKey(brand: string, model: string, year: number): string {
  return `${normalizeKey(brand)}|${normalizeKey(model)}|${year}`;
}

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

function cloneRules(rules: MaintenanceRule[]): MaintenanceRule[] {
  return rules.map(r => ({ ...r, commercialNames: [...r.commercialNames] }));
}

/**
 * Ajusta los intervalos del catálogo según la especificación técnica detectada
 * online (motor, combustible) y el tipo de uso del vehículo.
 */
export function adjustRulesForVehicle(
  rules: MaintenanceRule[],
  spec: VehicleSpec | null,
  usage: UsageType = 'normal'
): MaintenanceRule[] {
  const out = cloneRules(rules);
  const severe = usage === 'severe';

  // Reglas específicas para eléctricos
  if (spec?.electric) {
    const withEv = [...out, ...cloneRules(EV_RULES)];
    return applyUsage(withEv, severe);
  }

  if (spec) {
    for (const rule of out) {
      // Diésel: intervalos de aceite más cortos (por trabajo en frío y azufre)
      if (spec.diesel && (rule.category === 'aceite' || rule.category === 'filtro_aceite')) {
        rule.intervalKm = Math.round(rule.intervalKm * 0.7);
        rule.intervalMonths = Math.max(4, Math.round(rule.intervalMonths * 0.7));
        rule.origin = 'ajuste-tec';
        rule.description = `${rule.description ?? ''} Intervalo reducido por motor diésel.`.trim();
      }
      // Turbo: cambio de aceite más exigente
      if (spec.turbo && rule.category === 'aceite') {
        rule.intervalKm = Math.round(rule.intervalKm * 0.8);
        rule.intervalMonths = Math.max(4, Math.round(rule.intervalMonths * 0.8));
        rule.origin = 'ajuste-tec';
        rule.description = `${rule.description ?? ''} Intervalo reducido por motor turbo.`.trim();
      }
      // Híbrido: menos desgaste de frenos
      if (spec.hybrid && rule.category === 'pastillas_freno_del') {
        rule.intervalKm = Math.round(rule.intervalKm * 1.2);
        rule.origin = 'ajuste-tec';
        rule.description = `${rule.description ?? ''} Frenos lasts más por regeneración.`.trim();
      }
      // 4x4 / carga:AKE revisar Pastillas y discos
      if (/4x4|4WD|AWD|all.wheel/i.test(spec.driveType || '') && (rule.category === 'pastillas_freno_del' || rule.category === 'discos_freno_del')) {
        rule.intervalKm = Math.round(rule.intervalKm * 0.9);
        rule.origin = 'ajuste-tec';
      }
    }
  }

  return applyUsage(out, severe);
}

function applyUsage(rules: MaintenanceRule[], severe: boolean): MaintenanceRule[] {
  if (!severe) return rules;
  for (const rule of rules) {
    if (rule.severeIntervalKm) rule.intervalKm = rule.severeIntervalKm;
    if (rule.severeIntervalMonths) rule.intervalMonths = rule.severeIntervalMonths;
    rule.origin = 'ajuste-tec';
  }
  return rules;
}

// ============================================================================
// BÚSQUEDA LOCAL (offline-first)
// ============================================================================

/** Categorías que siempre se incluyen en el plan (esenciales). */
const ESSENTIAL_CATEGORIES: MaintenanceCategory[] = [
  'aceite',
  'filtro_aceite',
  'filtro_aire',
  'filtro_cabina',
  'pastillas_freno_del',
  'liquido_frenos',
  'refrigerante',
  'bujias',
  'bateria',
  'correa_accesorios',
  'suspension_direccion',
  'alineacion_balanceo',
];

/**
 * Plan local base: se combina el catálogo universal con reglas por marca
 * cuando existen (los intervalos varían por marca/modelo).
 */
export function getLocalRules(brand: string, model: string, year: number, usage: UsageType = 'normal'): MaintenanceRule[] {
  const normalizedBrand = normalizeKey(brand);
  const normalizedModel = normalizeKey(model);

  const brandOverrides: Record<string, Partial<Record<MaintenanceCategory, { km: number; months: number }>>> = {
    toyota: {
      aceite: { km: 5000, months: 6 },
      filtro_aceite: { km: 5000, months: 6 },
      filtro_aire: { km: 15000, months: 12 },
      pastillas_freno_del: { km: 30000, months: 24 },
    },
    honda: {
      aceite: { km: 8000, months: 12 },
      filtro_aceite: { km: 8000, months: 12 },
      filtro_aire: { km: 20000, months: 24 },
      pastillas_freno_del: { km: 35000, months: 24 },
    },
    nissan: {
      aceite: { km: 5000, months: 6 },
      filtro_aceite: { km: 5000, months: 6 },
    },
    chevrolet: {
      aceite: { km: 8000, months: 12 },
    },
    hyundai: {
      aceite: { km: 10000, months: 12 },
    },
    kia: {
      aceite: { km: 10000, months: 12 },
    },
    mazda: {
      aceite: { km: 10000, months: 12 },
    },
    ford: {
      aceite: { km: 8000, months: 12 },
    },
    mitsubishi: {
      aceite: { km: 5000, months: 6 },
    },
    suzuki: {
      aceite: { km: 5000, months: 6 },
    },
    volkswagen: {
      aceite: { km: 15000, months: 12 },
    },
  };

  // Reglas específicas por modelo (se aplican sobre el catálogo)
  const modelOverrides: Record<string, Partial<Record<MaintenanceCategory, { km: number; months: number }>>> = {
    'toyota|corolla': {
      aceite: { km: 5000, months: 6 },
      filtro_aceite: { km: 5000, months: 6 },
      filtro_aire: { km: 15000, months: 12 },
      pastillas_freno_del: { km: 30000, months: 24 },
      bujias: { km: 100000, months: 60 },
    },
    'honda|civic': {
      aceite: { km: 8000, months: 12 },
      filtro_aceite: { km: 8000, months: 12 },
      filtro_aire: { km: 20000, months: 24 },
      pastillas_freno_del: { km: 35000, months: 24 },
      liquido_frenos: { km: 40000, months: 36 },
    },
    'nissan|sentra': {
      aceite: { km: 5000, months: 6 },
      filtro_aceite: { km: 5000, months: 6 },
    },
    'toyota|hilux': {
      aceite: { km: 5000, months: 6 },
      filtro_aceite: { km: 5000, months: 6 },
      pastillas_freno_del: { km: 25000, months: 18 },
    },
    'toyota|fortuner': {
      aceite: { km: 5000, months: 6 },
      filtro_aceite: { km: 5000, months: 6 },
      pastillas_freno_del: { km: 25000, months: 18 },
    },
    'hyundai|tucson': { aceite: { km: 10000, months: 12 } },
    'kia|sportage': { aceite: { km: 10000, months: 12 } },
    'chevrolet|onix': { aceite: { km: 8000, months: 12 } },
    'volkswagen|golf': { aceite: { km: 15000, months: 12 } },
  };

  const modelKey = `${normalizedBrand}|${normalizedModel}`;
  const modelRule = modelOverrides[modelKey];
  const brandRule = brandOverrides[normalizedBrand];

  // El plan base incluye esenciales + extras
  const rules = cloneRules(BASE_RULES).filter(r => ESSENTIAL_CATEGORIES.includes(r.category));

  // Añadimos reglas de la marca/modelo que no estén en esenciales
  for (const r of BASE_RULES) {
    if (!rules.some(x => x.category === r.category)) {
      const hasBrandOrModelOverride = !!modelRule?.[r.category] || !!brandRule?.[r.category];
      if (hasBrandOrModelOverride) rules.push(r);
    }
  }

  // Aplicar overrides
  for (const rule of rules) {
    const ov = modelRule?.[rule.category] ?? brandRule?.[rule.category];
    if (ov) {
      rule.intervalKm = ov.km;
      rule.intervalMonths = ov.months;
      rule.origin = 'marca';
    }
  }

  // Ajustes por antigüedad del vehículo (más de 8 años → revisiones más seguidas)
  const age = new Date().getFullYear() - year;
  if (age >= 8) {
    for (const rule of rules) {
      if (rule.category === 'aceite' || rule.category === 'filtro_aceite' || rule.category === 'pastillas_freno_del') {
        rule.intervalKm = Math.round(rule.intervalKm * 0.9);
        rule.origin = 'ajuste-tec';
      }
    }
  }

  return adjustRulesForVehicle(rules, null, usage);
}

// ============================================================================
// BÚSQUEDA ONLINE
// ============================================================================

/**
 * Busca intervalos online. Usa el proveedor configurado si existe y, en todo
 * caso, enriquece con la especificación real del vehículo (NHTSA).
 * Devuelve null si no hay internet.
 */
export async function lookupMaintenanceRulesOnline(
  brand: string,
  model: string,
  year: number,
  vin?: string,
  usage: UsageType = 'normal'
): Promise<MaintenanceLookupResult | null> {
  const vehicleKey = makeVehicleKey(brand, model, year);

  let providerRules: MaintenanceRule[] | null = null;
  let spec: VehicleSpec | null = null;

  // 1) Proveedor externo de schedules (si está configurado)
  try {
    const raw = await fetchMaintenanceScheduleOnline(brand, model, year, vin);
    if (raw && raw.length) {
      providerRules = raw.map((r: any) => normalizeProviderRule(r));
    }
  } catch {
    providerRules = null;
  }

  // 2) Spec real del vehículo (NHTSA) — requiere internet
  try {
    spec = await fetchVehicleSpec(brand, model, year);
  } catch {
    spec = null;
  }

  // Si no hay ninguna fuente online disponible → null (fallback local)
  if (!providerRules && !spec) return null;

  // Base local + overrides del proveedor
  let rules = getLocalRules(brand, model, year, usage);

  if (providerRules) {
    const merged = new Map(rules.map(r => [r.category, r]));
    for (const pr of providerRules) {
      const existing = merged.get(pr.category);
      if (existing) {
        merged.set(pr.category, {
          ...existing,
          intervalKm: pr.intervalKm || existing.intervalKm,
          intervalMonths: pr.intervalMonths || existing.intervalMonths,
          name: pr.name || existing.name,
          origin: 'online',
        });
      } else {
        merged.set(pr.category, { ...pr, origin: 'online' });
      }
    }
    rules = Array.from(merged.values());
  }

  // Aplicar ajustes técnicos detectados online
  rules = adjustRulesForVehicle(rules, spec, usage);

  return {
    vehicleKey,
    rules,
    source: providerRules ? 'api' : 'api',
    online: true,
    matchedVehicle: spec ? { brand: spec.make, model: spec.model, year: spec.year } : undefined,
    vehicleSpec: spec
      ? { engine: spec.engine, fuelType: spec.fuelType }
      : undefined,
    fetchedAt: Date.now(),
  };
}

function normalizeProviderRule(r: any): MaintenanceRule {
  const category: MaintenanceCategory = r.category ?? 'otros';
  return {
    category,
    name: r.name ?? r.title ?? 'Mantenimiento',
    commercialNames: Array.isArray(r.commercialNames) ? r.commercialNames : [r.name ?? 'Servicio'],
    intervalKm: Number(r.intervalKm ?? r.interval_km ?? 10000),
    intervalMonths: Number(r.intervalMonths ?? r.interval_months ?? 12),
    description: r.description,
    origin: 'online',
  };
}

/**
 * Búsqueda híbrida: online primero, local de fallback.
 * Nunca lanza: si falla la red, devuelve el catálogo local.
 */
export async function lookupMaintenanceRulesHybrid(
  brand: string,
  model: string,
  year: number,
  vin?: string,
  usage: UsageType = 'normal'
): Promise<MaintenanceLookupResult> {
  const vehicleKey = makeVehicleKey(brand, model, year);
  try {
    const online = await lookupMaintenanceRulesOnline(brand, model, year, vin, usage);
    if (online) return online;
  } catch {
    // sin internet → local
  }
  return {
    vehicleKey,
    rules: getLocalRules(brand, model, year, usage),
    source: 'local',
    online: false,
    fetchedAt: Date.now(),
  };
}

/** Variante que recibe el vehículo completo. */
export async function lookupForVehicle(vehicle: Vehicle): Promise<MaintenanceLookupResult> {
  return lookupMaintenanceRulesHybrid(
    vehicle.brand,
    vehicle.model,
    vehicle.year,
    vehicle.vin,
    vehicle.usage ?? 'normal'
  );
}

/**
 * Genera las tareas de mantenimiento a partir de un plan.
 * Devuelve solo las tareas que aún no existen para ese vehículo.
 */
export function buildTasksFromRules(
  vehicle: Vehicle,
  rules: MaintenanceRule[],
  existing: MaintenanceTaskLike[]
): MaintenanceTaskLike[] {
  const now = Date.now();
  const out: MaintenanceTaskLike[] = [];
  const existingCategories = new Set(existing.map(t => t.category));

  for (const rule of rules) {
    if (existingCategories.has(rule.category)) continue;
    out.push({
      category: rule.category,
      name: rule.name,
      intervalKm: rule.intervalKm,
      intervalMonths: rule.intervalMonths,
      lastKm: vehicle.currentKm,
      lastDate: now,
      nextKm: vehicle.currentKm + rule.intervalKm,
      nextDate: now + rule.intervalMonths * MONTH_MS,
      status: 'ok',
      notes: rule.description,
      autoInterval: true,
    });
  }
  return out;
}

export interface MaintenanceTaskLike {
  category: MaintenanceCategory;
  name: string;
  intervalKm: number;
  intervalMonths: number;
  lastKm: number;
  lastDate: number;
  nextKm: number;
  nextDate: number;
  status: 'ok' | 'soon' | 'overdue';
  notes?: string;
  autoInterval?: boolean;
}
