/** Tipos centrales de Torko */

export type UsageType = 'normal' | 'severe';

export interface Vehicle {
  id: string;
  brand: string;           // Toyota, Honda, etc.
  model: string;           // Corolla, Civic
  year: number;            // 2020
  plate: string;           // ABC-123
  vin?: string;            // 17 chars - bin tarjeta propiedad
  currentKm: number;       // km actual (manual + GPS)
  usage: UsageType;        // 'severe' acorta intervalos (taxi, delivery, carga)
  fuelType?: string;       // "Gasoline", "Diesel", "Electric"
  engine?: string;         // descripción del motor (online)
  lastSyncAt?: number;     // última sincronización de datos online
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
  | 'zapatas_tambor'
  | 'liquido_frenos'
  | 'refrigerante'
  | 'correa_distribucion'
  | 'correa_accesorios'
  | 'bujias'
  | 'bateria'
  | 'amortiguadores'
  | 'suspension_direccion'
  | 'embrague'
  | 'electrico'
  | 'refrigeracion'
  | 'escape'
  | 'hidraulico'
  | 'motor_interno'
  | 'soportes'
  | 'carroceria'
  | 'alineacion_balanceo'
  | 'transmision'
  | 'frenos_estacionamiento'
  | 'filtro_aire_carbon'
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
  /** Fuente de la regla: catálogo curado, ajuste por especificación online, etc. */
  origin?: 'catalogo' | 'marca' | 'online' | 'ajuste-tec';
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
  /** Marca si el intervalo fue asignado automáticamente */
  autoInterval?: boolean;
  /** Timestamp del último marcado como "Hecho" (si lo hubo) */
  completedAt?: number;
  /** true = servicio ya realizado; vive en el historial y no estorba el plan */
  completed?: boolean;
  /** Número de veces que se completó este servicio */
  doneCount?: number;
  /** Costo del servicio en soles (opcional) */
  price?: number;
  createdAt: number;
  updatedAt: number;
}

export interface SparePart {
  id: string;
  vehicleId: string;
  commercialName: string;      // nombre comercial Perú: "Pastilla freno Bosch BP123"
  category?: MaintenanceCategory; // detectada automáticamente del catálogo
  installKm: number;           // km en que se instaló
  installDate: number;         // fecha instalación
  intervalKm: number;          // vida útil en km (del fabricante o catálogo)
  intervalMonths: number;      // vida útil en meses
  nextKm: number;              // installKm + intervalKm
  nextDate: number;            // installDate + intervalMonths
  brand?: string;              // marca del repuesto
  partNumber?: string;         // número de parte
  price?: number;              // precio pagado (soles)
  notes?: string;
  status: 'ok' | 'soon' | 'overdue';
  /** true cuando el intervalo proviene del catálogo automático */
  autoInterval?: boolean;
  /** Etiqueta de la pieza detectada (p.ej. "Pastillas de freno") */
  matchedLabel?: string;
  createdAt: number;
  updatedAt: number;
}

export type LookupSource = 'local' | 'api' | 'manual' | 'catalogo';

export interface MaintenanceLookupResult {
  vehicleKey: string;          // marca|modelo|año
  rules: MaintenanceRule[];
  source: LookupSource;
  /** true cuando los datos se obtuvieron de internet */
  online: boolean;
  /** Marca/modelo/año normalizados por la fuente online */
  matchedVehicle?: { brand: string; model: string; year: number };
  /** Motor / combustible detectados online */
  vehicleSpec?: { engine?: string; fuelType?: string };
  fetchedAt: number;
}

export interface AppSettings {
  notificationsEnabled: boolean;
  notifySoonKm: number;        // avisar X km antes
  notifySoonDays: number;      // avisar X días antes
  useGpsTracking: boolean;     // trackear km con GPS
  autoLookup: boolean;         // buscar intervalos online automáticamente
  autoNotifications: boolean;  // reprogramar recordatorios al cambiar datos
  dataSaver: boolean;          // no refrescar datos online en segundo plano
  theme: 'dark' | 'light';     // futuro
  unit: 'km' | 'mi';           // km para Perú
}

export const DEFAULT_SETTINGS: AppSettings = {
  notificationsEnabled: true,
  notifySoonKm: 500,
  notifySoonDays: 30,
  useGpsTracking: true,
  autoLookup: true,
  autoNotifications: true,
  dataSaver: false,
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
  zapatas_tambor: 'Zapatas / tambores de freno',
  liquido_frenos: 'Líquido de frenos',
  refrigerante: 'Refrigerante / Anticongelante',
  correa_distribucion: 'Correa de distribución',
  correa_accesorios: 'Correa de accesorios',
  bujias: 'Bujías',
  bateria: 'Batería',
  amortiguadores: 'Amortiguadores',
  suspension_direccion: 'Suspensión y dirección',
  embrague: 'Embrague (clutch)',
  electrico: 'Eléctrico e inyección',
  refrigeracion: 'Refrigeración (bomba de agua)',
  escape: 'Sistema de escape',
  hidraulico: 'Dirección hidráulica',
  motor_interno: 'Motor interno',
  soportes: 'Soportes y bases',
  carroceria: 'Carrocería e iluminación',
  alineacion_balanceo: 'Alineación y balanceo',
  transmision: 'Aceite de transmisión',
  frenos_estacionamiento: 'Freno de estacionamiento',
  filtro_aire_carbon: 'Filtro de aire (carbón)',
  otros: 'Otro mantenimiento',
};

/** Etiquetas cortas para chips / píldoras */
export const MAINTENANCE_CATEGORIES_SHORT: Record<MaintenanceCategory, string> = {
  aceite: 'Aceite',
  filtro_aceite: 'Filtro aceite',
  filtro_aire: 'Filtro aire',
  filtro_combustible: 'Filtro comb.',
  filtro_cabina: 'Filtro cabina',
  pastillas_freno_del: 'Pastillas del.',
  pastillas_freno_tras: 'Pastillas tras.',
  discos_freno_del: 'Discos del.',
  discos_freno_tras: 'Discos tras.',
  zapatas_tambor: 'Zapatas',
  liquido_frenos: 'Liq. frenos',
  refrigerante: 'Refrigerante',
  correa_distribucion: 'Correa dist.',
  correa_accesorios: 'Correa acc.',
  bujias: 'Bujías',
  bateria: 'Batería',
  amortiguadores: 'Amortiguadores',
  suspension_direccion: 'Suspensión',
  embrague: 'Embrague',
  electrico: 'Eléctrico',
  refrigeracion: 'Refri. agua',
  escape: 'Escape',
  hidraulico: 'Hidráulico',
  motor_interno: 'Motor',
  soportes: 'Soportes',
  carroceria: 'Carrocería',
  alineacion_balanceo: 'Alineación',
  transmision: 'Transmisión',
  frenos_estacionamiento: 'Freno estac.',
  filtro_aire_carbon: 'Filtro carbón',
  otros: 'Otros',
};
