/** Tipos centrales de Zaja Motor */

export interface Vehicle {
  id: string;
  brand: string;           // Toyota, Honda, etc.
  model: string;           // Corolla, Civic
  year: number;            // 2020
  plate: string;           // ABC-123
  vin?: string;            // 17 chars - bin tarjeta propiedad
  currentKm: number;       // km actual (manual + GPS)
  createdAt: number;
  updatedAt: number;
}

export type MaintenanceCategory =
  | 'aceite'
  | 'filtro_aceite'
  | 'filtro_aire'
  | 'filtro_combustible'
  | 'filtro_cabina'
  | 'pastillas_freno_del'
  | 'pastillas_freno_tras'
  | 'discos_freno_del'
  | 'discos_freno_tras'
  | 'liquido_frenos'
  | 'refrigerante'
  | 'correa_distribucion'
  | 'correa_accesorios'
  | 'bujias'
  | 'bateria'
  | 'amortiguadores'
  | 'alineacion_balanceo'
  | 'otros';

export interface MaintenanceRule {
  category: MaintenanceCategory;
  name: string;                    // Nombre amigable: "Cambio de aceite"
  commercialNames: string[];       // Nombres comerciales Perú: ["Aceite 5W-30", "Aceite sintético"]
  intervalKm: number;              // cada X km
  intervalMonths: number;          // o cada X meses
  severeIntervalKm?: number;       // uso severo (taxi, ciudad, etc.)
  severeIntervalMonths?: number;
  description?: string;
}

export interface MaintenanceTask {
  id: string;
  vehicleId: string;
  category: MaintenanceCategory;
  name: string;
  intervalKm: number;
  intervalMonths: number;
  lastKm: number;          // km cuando se hizo la última vez
  lastDate: number;        // timestamp última vez
  nextKm: number;          // calculado: lastKm + intervalKm
  nextDate: number;        // calculado: lastDate + intervalMonths
  status: 'ok' | 'soon' | 'overdue';  // derivado
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SparePart {
  id: string;
  vehicleId: string;
  commercialName: string;      // nombre comercial Perú: "Pastilla freno Bosch BP123"
  category?: MaintenanceCategory; // opcional, para ligar a regla
  installKm: number;           // km en que se instaló
  installDate: number;         // fecha instalación
  intervalKm: number;          // vida útil en km (del fabricante o regla)
  intervalMonths: number;      // vida útil en meses
  nextKm: number;              // installKm + intervalKm
  nextDate: number;            // installDate + intervalMonths
  brand?: string;              // marca del repuesto
  partNumber?: string;         // número de parte
  price?: number;              // precio pagado (soles)
  notes?: string;
  status: 'ok' | 'soon' | 'overdue';
  createdAt: number;
  updatedAt: number;
}

export interface MaintenanceLookupResult {
  vehicleKey: string;          // marca|modelo|año|vin?
  rules: MaintenanceRule[];
  source: 'local' | 'api' | 'manual';
  fetchedAt: number;
}

export interface AppSettings {
  notificationsEnabled: boolean;
  notifySoonKm: number;        // avisar X km antes
  notifySoonDays: number;      // avisar X días antes
  useGpsTracking: boolean;     // trackear km con GPS
  theme: 'dark' | 'light';     // futuro
  unit: 'km' | 'mi';           // km para Perú
}

export const DEFAULT_SETTINGS: AppSettings = {
  notificationsEnabled: true,
  notifySoonKm: 500,
  notifySoonDays: 30,
  useGpsTracking: true,
  theme: 'dark',
  unit: 'km',
};

export const MAINTENANCE_CATEGORIES_LABELS: Record<MaintenanceCategory, string> = {
  aceite: 'Cambio de aceite',
  filtro_aceite: 'Filtro de aceite',
  filtro_aire: 'Filtro de aire',
  filtro_combustible: 'Filtro de combustible',
  filtro_cabina: 'Filtro de cabina',
  pastillas_freno_del: 'Pastillas freno delanteras',
  pastillas_freno_tras: 'Pastillas freno traseras',
  discos_freno_del: 'Discos freno delanteros',
  discos_freno_tras: 'Discos freno traseros',
  liquido_frenos: 'Líquido de frenos',
  refrigerante: 'Refrigerante / Anticongelante',
  correa_distribucion: 'Correa de distribución',
  correa_accesorios: 'Correa de accesorios',
  bujias: 'Bujías',
  bateria: 'Batería',
  amortiguadores: 'Amortiguadores',
  alineacion_balanceo: 'Alineación y balanceo',
  otros: 'Otro mantenimiento',
};