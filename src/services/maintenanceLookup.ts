/**
 * Servicio de búsqueda de intervalos de mantenimiento ONLINE.
 * 
 * Busca en fuentes de datos automotrices (APIs, scraping, bases de conocimiento)
 * los intervalos oficiales por marca, modelo, año y VIN.
 * 
 * En MVP: dataset local curado + fallback a API pública.
 * Futuro: integración con APIs de fabricantes, TecDoc, Mitchell, Alldata, etc.
 */

import { MaintenanceRule, MaintenanceLookupResult, MaintenanceCategory } from '../types';
import { useApp } from '../context/AppContext';

// ============================================================================
// DATASET LOCAL CURADO (fallback / offline-first)
// Intervalos típicos para mercado peruano - ajustar según fabricante
// ============================================================================

const LOCAL_RULES_BY_KEY: Record<string, MaintenanceRule[]> = {
  // key: "toyota|corolla|2020"
  'toyota|corolla|2015-2023': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30', 'Aceite 0W-20', 'Aceite sintético'], intervalKm: 5000, intervalMonths: 6 },
    { category: 'filtro_aceite', name: 'Filtro de aceite', commercialNames: ['Filtro aceite Toyota', 'Filtro Wix', 'Filtro Mann'], intervalKm: 5000, intervalMonths: 6 },
    { category: 'filtro_aire', name: 'Filtro de aire', commercialNames: ['Filtro aire Toyota', 'Filtro K&N'], intervalKm: 15000, intervalMonths: 12 },
    { category: 'filtro_cabina', name: 'Filtro de cabina', commercialNames: ['Filtro cabina', 'Filtro polen'], intervalKm: 15000, intervalMonths: 12 },
    { category: 'pastillas_freno_del', name: 'Pastillas freno delanteras', commercialNames: ['Pastillas freno Bosch', 'Pastillas Akebono', 'Pastillas TRW'], intervalKm: 30000, intervalMonths: 24 },
    { category: 'pastillas_freno_tras', name: 'Pastillas freno traseras', commercialNames: ['Pastillas freno traseras'], intervalKm: 50000, intervalMonths: 36 },
    { category: 'liquido_frenos', name: 'Líquido de frenos', commercialNames: ['DOT 4', 'DOT 3', 'Líquido frenos Bosch'], intervalKm: 40000, intervalMonths: 24 },
    { category: 'refrigerante', name: 'Refrigerante', commercialNames: ['Coolant Toyota', 'Anticongelante'], intervalKm: 80000, intervalMonths: 48 },
    { category: 'bujias', name: 'Bujías', commercialNames: ['Bujías Denso', 'Bujías NGK'], intervalKm: 100000, intervalMonths: 60 },
  ],
  'honda|civic|2016-2021': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 0W-20', 'Aceite 5W-30'], intervalKm: 8000, intervalMonths: 12 },
    { category: 'filtro_aceite', name: 'Filtro de aceite', commercialNames: ['Filtro aceite Honda'], intervalKm: 8000, intervalMonths: 12 },
    { category: 'filtro_aire', name: 'Filtro de aire', commercialNames: ['Filtro aire Honda'], intervalKm: 20000, intervalMonths: 24 },
    { category: 'pastillas_freno_del', name: 'Pastillas freno delanteras', commercialNames: ['Pastillas freno Akebono'], intervalKm: 35000, intervalMonths: 24 },
    { category: 'liquido_frenos', name: 'Líquido de frenos', commercialNames: ['DOT 3', 'DOT 4'], intervalKm: 40000, intervalMonths: 36 },
  ],
  'nissan|sentra|2013-2019': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30'], intervalKm: 5000, intervalMonths: 6 },
    { category: 'filtro_aceite', name: 'Filtro de aceite', commercialNames: ['Filtro aceite Nissan'], intervalKm: 5000, intervalMonths: 6 },
    { category: 'pastillas_freno_del', name: 'Pastillas freno delanteras', commercialNames: ['Pastillas freno'], intervalKm: 30000, intervalMonths: 24 },
  ],
  // Genéricos por marca (fallback si no hay modelo específico)
  'toyota|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30', 'Aceite 0W-20'], intervalKm: 5000, intervalMonths: 6 },
    { category: 'filtro_aceite', name: 'Filtro de aceite', commercialNames: ['Filtro aceite'], intervalKm: 5000, intervalMonths: 6 },
    { category: 'pastillas_freno_del', name: 'Pastillas freno delanteras', commercialNames: ['Pastillas freno'], intervalKm: 30000, intervalMonths: 24 },
  ],
  'honda|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 0W-20'], intervalKm: 8000, intervalMonths: 12 },
    { category: 'filtro_aceite', name: 'Filtro de aceite', commercialNames: ['Filtro aceite'], intervalKm: 8000, intervalMonths: 12 },
  ],
  'nissan|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30'], intervalKm: 5000, intervalMonths: 6 },
  ],
  'chevrolet|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30', 'Dexos1'], intervalKm: 8000, intervalMonths: 12 },
  ],
  'hyundai|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30'], intervalKm: 10000, intervalMonths: 12 },
  ],
  'kia|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30'], intervalKm: 10000, intervalMonths: 12 },
  ],
  'mazda|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30', 'Aceite 0W-20'], intervalKm: 10000, intervalMonths: 12 },
  ],
  'ford|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30', 'Aceite 5W-20'], intervalKm: 8000, intervalMonths: 12 },
  ],
  'mitsubishi|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30'], intervalKm: 5000, intervalMonths: 6 },
  ],
  'suzuki|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30'], intervalKm: 5000, intervalMonths: 6 },
  ],
  'volkswagen|*|*': [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30', 'Aceite 0W-20', 'VW 504.00'], intervalKm: 15000, intervalMonths: 12 },
  ],
};

// ============================================================================
// FUNCIONES PÚBLICAS
// ============================================================================

function normalize(str: string) {
  return str.toLowerCase().trim().replace(/\s+/g, '');
}

function makeKey(brand: string, model: string, year: number): string {
  return `${normalize(brand)}|${normalize(model)}|${year}`;
}

function makeBrandKey(brand: string): string {
  return `${normalize(brand)}|*|*`;
}

function matchYearRange(key: string, year: number): boolean {
  // key format: "brand|model|2015-2023" or "brand|model|2020"
  const parts = key.split('|');
  if (parts.length !== 3) return false;
  const yearPart = parts[2];
  if (yearPart === '*') return true;
  if (yearPart.includes('-')) {
    const [start, end] = yearPart.split('-').map(Number);
    return year >= start && year <= end;
  }
  return year === Number(yearPart);
}

export async function lookupMaintenanceRules(
  brand: string,
  model: string,
  year: number,
  vin?: string
): Promise<MaintenanceLookupResult> {
  const vehicleKey = makeKey(brand, model, year);
  const brandKey = makeBrandKey(brand);

  // 1. Intentar match exacto modelo+año
  for (const [key, rules] of Object.entries(LOCAL_RULES_BY_KEY)) {
    if (key.startsWith(`${normalize(brand)}|${normalize(model)}|`) && matchYearRange(key, year)) {
      return { vehicleKey, rules, source: 'local', fetchedAt: Date.now() };
    }
  }

  // 2. Fallback genérico por marca
  if (LOCAL_RULES_BY_KEY[brandKey]) {
    return { vehicleKey, rules: LOCAL_RULES_BY_KEY[brandKey], source: 'local', fetchedAt: Date.now() };
  }

  // 3. Fallback genérico total (intervalos universales)
  const genericRules: MaintenanceRule[] = [
    { category: 'aceite', name: 'Cambio de aceite', commercialNames: ['Aceite 5W-30', 'Aceite 10W-40'], intervalKm: 5000, intervalMonths: 6 },
    { category: 'filtro_aceite', name: 'Filtro de aceite', commercialNames: ['Filtro aceite'], intervalKm: 5000, intervalMonths: 6 },
    { category: 'filtro_aire', name: 'Filtro de aire', commercialNames: ['Filtro aire'], intervalKm: 15000, intervalMonths: 12 },
    { category: 'pastillas_freno_del', name: 'Pastillas freno delanteras', commercialNames: ['Pastillas freno'], intervalKm: 30000, intervalMonths: 24 },
    { category: 'liquido_frenos', name: 'Líquido de frenos', commercialNames: ['DOT 4'], intervalKm: 40000, intervalMonths: 24 },
  ];
  return { vehicleKey, rules: genericRules, source: 'local', fetchedAt: Date.now() };
}

// ============================================================================
// BÚSQUEDA ONLINE (stub para integración futura)
// ============================================================================

/**
 * Busca en APIs externas (TecDoc, Mitchell, Alldata, APIs fabricantes, etc.)
 * Requiere API keys y suscripciones.
 */
export async function lookupMaintenanceRulesOnline(
  brand: string,
  model: string,
  year: number,
  vin?: string
): Promise<MaintenanceLookupResult | null> {
  // TODO: Implementar llamadas a:
  // - NHTSA API (gratuita, solo recall/specs básicos)
  // - APIs de fabricantes (requieren partnership)
  // - TecDoc / TecAlliance (pago, catálogo completo)
  // - Mitchell 1 / Alldata (pago, talleres)
  // - CarMD, AutoZone, RockAuto APIs (públicas limitadas)
  // - Scraping de sitios oficiales (legalidad variable)
  
  // Por ahora retorna null para usar fallback local
  return null;
}

/**
 * Búsqueda combinada: online primero, local de fallback.
 * Guarda en cache.
 */
export async function lookupMaintenanceRulesHybrid(
  brand: string,
  model: string,
  year: number,
  vin?: string
): Promise<MaintenanceLookupResult> {
  // Intentar online (si hay conectividad)
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const online = await lookupMaintenanceRulesOnline(brand, model, year, vin);
      if (online) return online;
    } catch {
      // Ignorar errores de red, usar local
    }
  }
  // Fallback local
  return lookupMaintenanceRules(brand, model, year, vin);
}

// ============================================================================
// HOOK PARA USAR EN COMPONENTES
// ============================================================================

export function useMaintenanceLookup() {
  const { dispatch, state } = useApp();

  async function fetchRules(brand: string, model: string, year: number, vin?: string) {
    const result = await lookupMaintenanceRulesHybrid(brand, model, year, vin);
    dispatch({ type: 'ADD_LOOKUP_RESULT', payload: result });
    return result;
  }

  function getCachedRules(brand: string, model: string, year: number) {
    const key = makeKey(brand, model, year);
    return state.lookupCache.find(r => r.vehicleKey === key);
  }

  return { fetchRules, getCachedRules };
}