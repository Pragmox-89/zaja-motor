/**
 * Cliente de API — conexión a internet automática.
 *
 * Fuentes reales usadas (todas públicas / gratuitas):
 *  - NHTSA vPIC API  → decode de VIN, marcas, modelos, specs del motor
 *  - NHTSA Recalls   → recalls de seguridad (campañas de fabricante)
 *  - Proveedor de schedules de mantenimiento (configurable) → intervalos
 *
 * Todo con: timeout, reintentos, cache con TTL y fallback offline.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Vehicle } from '../types';

const TIMEOUT_MS = 12000;
const CACHE_PREFIX = 'zaja:api:v1:';
const DEFAULT_TTL = 24 * 60 * 60 * 1000; // 24h

export interface VinDecodeResult {
  vin: string;
  make: string;
  model: string;
  year: number;
  trim?: string;
  bodyClass?: string;
  driveType?: string;
  engine?: string;
  cylinders?: string;
  displacementL?: number;
  fuelType?: string;
  plantCountry?: string;
}

export interface RecallItem {
  component: string;
  summary: string;
  consequence: string;
  remedy: string;
  campaignNumber: string;
  reportReceivedDate: string;
}

export interface MakeOption {
  id: number;
  name: string;
}

export interface ModelOption {
  id: number;
  name: string;
}

// ============================================================================
// CORE FETCH con timeout + reintentos
// ============================================================================

async function fetchWithTimeout(url: string, timeout = TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJSON<T>(url: string, retries = 2): Promise<T> {
  let lastError: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchWithTimeout(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (err: any) {
      lastError = err;
      if (attempt < retries) {
        // backoff exponencial: 400ms, 800ms
        await new Promise(r => setTimeout(r, 400 * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

// ============================================================================
// CACHE con TTL
// ============================================================================

interface CacheEntry<T> {
  data: T;
  fetchedAt: number;
  ttl: number;
}

async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry<T>;
    if (Date.now() - entry.fetchedAt > entry.ttl) return null;
    return entry.data;
  } catch {
    return null;
  }
}

async function cacheSet<T>(key: string, data: T, ttl = DEFAULT_TTL) {
  try {
    const entry: CacheEntry<T> = { data, fetchedAt: Date.now(), ttl };
    await AsyncStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {}
}

export async function clearApiCache() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const ours = keys.filter(k => k.startsWith(CACHE_PREFIX));
    await Promise.all(ours.map(k => AsyncStorage.removeItem(k)));
  } catch {}
}

// ============================================================================
// NHTSA vPIC — VIN decode
// ============================================================================

const VPIC = 'https://vpic.nhtsa.dot.gov/api';

export async function fetchVehicleByVin(vin: string): Promise<VinDecodeResult | null> {
  const cleanVin = vin.trim().toUpperCase().replace(/\s/g, '');
  if (cleanVin.length !== 17) return null;

  const key = `vin:${cleanVin}`;
  const cached = await cacheGet<VinDecodeResult>(key);
  if (cached) return cached;

  const data = await fetchJSON<any>(`${VPIC}/vehicles/DecodeVinValuesExtended/${cleanVin}?format=json`);

  const results = data?.Results?.[0];
  if (!results) return null;

  // ErrorCode es un CSV de códigos; "0" significa sin errores
  const errorCodes = String(results.ErrorCode ?? '').split(',').map(s => s.trim());
  const hasHardError = errorCodes.some(c => c && c !== '0' && /^[1-9]/.test(c) && !/^[1-3],?7/.test(c));
  if (hasHardError && !results.Make) return null;

  const decoded: VinDecodeResult = {
    vin: cleanVin,
    make: results.Make || '',
    model: results.Model || '',
    year: Number(results.ModelYear) || 0,
    trim: results.Trim || undefined,
    bodyClass: results.BodyClass || undefined,
    driveType: results.DriveType || undefined,
    engine: results.EngineModel || undefined,
    cylinders: results.EngineCylinders || undefined,
    displacementL: results.EngineDisplacement ? Number(results.EngineDisplacement) : undefined,
    fuelType: results.FuelTypePrimary || undefined,
    plantCountry: results.PlantCountry || undefined,
  };

  await cacheSet(key, decoded, 30 * 24 * 60 * 60 * 1000); // VIN no cambia: 30 días
  return decoded;
}

// ============================================================================
// NHTSA vPIC — marcas y modelos (para autocompletado dinámico)
// ============================================================================

export async function fetchMakes(): Promise<MakeOption[]> {
  const key = 'makes';
  const cached = await cacheGet<MakeOption[]>(key);
  if (cached) return cached;

  const data = await fetchJSON<any>(`${VPIC}/vehicles/GetAllMakes?format=json`);
  const makes = (data?.Results || [])
    .filter((m: any) => m && m.MakeName)
    .map((m: any) => ({ id: m.MakeId, name: m.MakeName }));

  await cacheSet(key, makes, 30 * 24 * 60 * 60 * 1000);
  return makes;
}

export async function fetchModels(makeName: string, year?: number): Promise<ModelOption[]> {
  const key = `models:${makeName.toLowerCase()}:${year || 'all'}`;
  const cached = await cacheGet<ModelOption[]>(key);
  if (cached) return cached;

  const makes = await fetchMakes();
  const make = makes.find(m => m.name.toLowerCase() === makeName.toLowerCase());
  if (!make) return [];

  const url = year
    ? `${VPIC}/vehicles/GetModelsForMakeIdYear/${make.id}?modelYear=${year}&format=json`
    : `${VPIC}/vehicles/GetModelsForMakeId/${make.id}?format=json`;

  const data = await fetchJSON<any>(url);
  const models = (data?.Results || [])
    .filter((m: any) => m && m.ModelName)
    .map((m: any) => ({ id: m.ModelId, name: m.ModelName }));

  await cacheSet(key, models, 30 * 24 * 60 * 60 * 1000);
  return models;
}

// ============================================================================
// NHTSA — specs de vehículo por marca/modelo/año (usado para afinar intervalos)
// ============================================================================

export interface VehicleSpec {
  make: string;
  model: string;
  year: number;
  engine?: string;
  cylinders?: string;
  fuelType?: string;
  driveType?: string;
  bodyClass?: string;
  hybrid?: boolean;
  electric?: boolean;
  turbo?: boolean;
  diesel?: boolean;
}

export async function fetchVehicleSpec(
  brand: string,
  model: string,
  year: number
): Promise<VehicleSpec | null> {
  const key = `spec:${brand.toLowerCase()}|${model.toLowerCase()}|${year}`;
  const cached = await cacheGet<VehicleSpec>(key);
  if (cached) return cached;

  try {
    const makes = await fetchMakes();
    const make = makes.find(m => m.name.toLowerCase() === brand.toLowerCase());
    if (!make) return null;

    const data = await fetchJSON<any>(
      `${VPIC}/vehicles/GetVehicleVariableValuesList/${make.id}?format=json`
    );
    const variables = data?.Results || [];
    const findVar = (name: string) => {
      const v = variables.find((x: any) => x?.VariableName === name);
      return v?.Values || [];
    };

    const modelEntry = findVar('Model').find((m: any) => m?.Value === model);
    if (!modelEntry) return null;

    // Valores del motor para ese modelo
    const engineValues = findVar('EngineModel');
    const displacementValues = findVar('EngineDisplacement');
    const cylinderValues = findVar('EngineCylinders');
    const fuelValues = findVar('FuelTypePrimary');
    const driveValues = findVar('DriveType');
    const bodyValues = findVar('BodyClass');

    const engine = engineValues.find((e: any) => e?.ModelId === modelEntry.ModelId)?.Value;
    const displacement = displacementValues.find((e: any) => e?.ModelId === modelEntry.ModelId)?.Value;
    const cylinders = cylinderValues.find((e: any) => e?.ModelId === modelEntry.ModelId)?.Value;
    const fuelType = fuelValues.find((e: any) => e?.ModelId === modelEntry.ModelId)?.Value;
    const driveType = driveValues.find((e: any) => e?.ModelId === modelEntry.ModelId)?.Value;
    const bodyClass = bodyValues.find((e: any) => e?.ModelId === modelEntry.ModelId)?.Value;

    const spec: VehicleSpec = {
      make: make.name,
      model,
      year,
      engine: engine || undefined,
      cylinders: cylinders || undefined,
      fuelType: fuelType || undefined,
      driveType: driveType || undefined,
      bodyClass: bodyClass || undefined,
      hybrid: /hybrid/i.test(fuelType || '') || /hybrid/i.test(engine || ''),
      electric: /electric/i.test(fuelType || ''),
      turbo: /turbo/i.test(engine || '') || /turbo/i.test(displacement || ''),
      diesel: /diesel/i.test(fuelType || ''),
    };

    await cacheSet(key, spec, 30 * 24 * 60 * 60 * 1000);
    return spec;
  } catch {
    return null;
  }
}

// ============================================================================
// NHTSA — recalls de seguridad (valor real online)
// ============================================================================

export async function fetchRecallsForVehicle(
  brand: string,
  model: string,
  year: number
): Promise<RecallItem[]> {
  const key = `recalls:${brand.toLowerCase()}|${model.toLowerCase()}|${year}`;
  const cached = await cacheGet<RecallItem[]>(key);
  if (cached) return cached;

  try {
    const params = new URLSearchParams({
      make: brand.toUpperCase(),
      model: model.toUpperCase(),
      year: String(year),
    });
    const data = await fetchJSON<any>(
      `https://api.nhtsa.gov/recalls/recallsByVehicle?${params.toString()}`,
      1
    );
    const results = data?.results || [];
    const recalls: RecallItem[] = results.slice(0, 20).map((r: any) => ({
      component: r.component || '',
      summary: r.summary || '',
      consequence: r.consequence || '',
      remedy: r.remedy || '',
      campaignNumber: r.campaignNumber || '',
      reportReceivedDate: r.reportReceivedDate || '',
    }));
    await cacheSet(key, recalls, 7 * 24 * 60 * 60 * 1000);
    return recalls;
  } catch {
    return [];
  }
}

// ============================================================================
// PROVEEDOR ONLINE DE INTERVALOS DE MANTENIMIENTO
// ============================================================================

/**
 * Configura un endpoint externo que devuelva intervalos de mantenimiento.
 * Formato esperado (JSON):
 *   { "intervals": [ { "name": "...", "intervalKm": 5000, "intervalMonths": 6, "category": "aceite" } ] }
 *
 * Ejemplos de proveedores (requieren key):
 *   - TecDoc / TecAlliance
 *   - API de fabricante
 *   - AutoData / CarMD
 * Se configura en app.json -> extra.apiConfig.maintenanceScheduleUrl
 */
let MAINTENANCE_PROVIDER_URL: string | null = null;
let MAINTENANCE_PROVIDER_KEY: string | null = null;

export function configureApiProvider(url?: string | null, key?: string | null) {
  MAINTENANCE_PROVIDER_URL = url || null;
  MAINTENANCE_PROVIDER_KEY = key || null;
}

export function getApiProviderConfig() {
  return { url: MAINTENANCE_PROVIDER_URL, hasKey: !!MAINTENANCE_PROVIDER_KEY };
}

export async function fetchMaintenanceScheduleOnline(
  brand: string,
  model: string,
  year: number,
  vin?: string
): Promise<any[] | null> {
  if (!MAINTENANCE_PROVIDER_URL) return null;

  try {
    const params = new URLSearchParams({
      brand,
      model,
      year: String(year),
      ...(vin ? { vin } : {}),
    });
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (MAINTENANCE_PROVIDER_KEY) headers['x-api-key'] = MAINTENANCE_PROVIDER_KEY;

    const res = await fetchWithTimeout(`${MAINTENANCE_PROVIDER_URL}?${params}`, 15000);
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.intervals) ? data.intervals : Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

// ============================================================================
// SINCRONIZACIÓN DE VEHÍCULO (automática)
// ============================================================================

export interface SyncResult {
  vehicle: Vehicle;
  enriched: boolean;
  source: 'vin' | 'spec' | 'none';
  warnings: string[];
}

/**
 * Enriquece automáticamente un vehículo con datos online.
 * Si hay VIN → decode completo + motor specs.
 */
export async function syncVehicleOnline(vehicle: Vehicle): Promise<SyncResult> {
  const warnings: string[] = [];

  if (vehicle.vin && vehicle.vin.length === 17) {
    try {
      const decoded = await fetchVehicleByVin(vehicle.vin);
      if (decoded && decoded.make) {
        const enriched: Vehicle = {
          ...vehicle,
          brand: decoded.make || vehicle.brand,
          model: decoded.model || vehicle.model,
          year: decoded.year || vehicle.year,
          engine: decoded.engine || vehicle.engine,
          fuelType: decoded.fuelType || vehicle.fuelType,
          lastSyncAt: Date.now(),
          updatedAt: Date.now(),
        };
        return { vehicle: enriched, enriched: true, source: 'vin', warnings };
      }
      warnings.push('VIN no reconocido por la fuente');
    } catch (err: any) {
      warnings.push(`Sin conexión: ${err?.message || 'error de red'}`);
    }
  }

  // Fallback: spec por marca/modelo/año
  try {
    const spec = await fetchVehicleSpec(vehicle.brand, vehicle.model, vehicle.year);
    if (spec) {
      const enriched: Vehicle = {
        ...vehicle,
        engine: spec.engine || vehicle.engine,
        fuelType: spec.fuelType || vehicle.fuelType,
        lastSyncAt: Date.now(),
        updatedAt: Date.now(),
      };
      return { vehicle: enriched, enriched: true, source: 'spec', warnings };
    }
  } catch {
    // sin internet
  }

  if (!warnings.length) warnings.push('Sin VIN: datos online limitados');
  return { vehicle, enriched: false, source: 'none', warnings };
}

/** Ping rápido para detectar conectividad real (no solo "hay wifi") */
export async function pingInternet(): Promise<boolean> {
  try {
    const res = await fetchWithTimeout('https://vpic.nhtsa.dot.gov/api/vehicles/GetAllMakes?format=json', 5000);
    return res.ok;
  } catch {
    return false;
  }
}
