import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Vehicle,
  MaintenanceTask,
  SparePart,
  AppSettings,
  DEFAULT_SETTINGS,
  MaintenanceLookupResult,
} from '../types';
import { useConnectivity, ConnectivityState } from '../services/connectivity';
import { rescheduleNotifications } from '../services/notifications';
import { startKmTracking, stopKmTracking, requestLocationPermissions } from '../services/locationTracking';
import { lookupForVehicle, buildTasksFromRules, MaintenanceTaskLike } from '../services/maintenanceLookup';
import { autoCompletePart, defaultIntervalFor } from '../services/partsCatalog';

const STORAGE_KEYS = {
  vehicles: 'zaja:vehicles:v1',
  tasks: 'zaja:tasks:v1',
  parts: 'zaja:parts:v1',
  settings: 'zaja:settings:v1',
  lookupCache: 'zaja:lookup:v1',
  selectedVehicle: 'zaja:selectedVehicle:v1',
} as const;

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export type State = {
  vehicles: Vehicle[];
  tasks: MaintenanceTask[];
  parts: SparePart[];
  settings: AppSettings;
  lookupCache: MaintenanceLookupResult[];
  selectedVehicleId: string | null;
  hydrated: boolean;
  /** true mientras se buscan intervalos online */
  syncing: boolean;
  /** mensajes cortos para mostrar en la UI */
  lastSyncMessage: string | null;
  /** aviso efímero en pantalla (confirmaciones) */
  toast: ToastState | null;
};

export type ToastKind = 'ok' | 'error' | 'info';

export type ToastState = {
  /** id incremental: permite re-disparar el mismo mensaje */
  id: number;
  message: string;
  kind: ToastKind;
};

export type Action =
  | { type: 'HYDRATE'; payload: Partial<State> }
  | { type: 'ADD_VEHICLE'; payload: Vehicle }
  | { type: 'UPDATE_VEHICLE'; payload: Vehicle }
  | { type: 'DELETE_VEHICLE'; payload: string }
  | { type: 'SET_VEHICLES'; payload: Vehicle[] }
  | { type: 'SET_CURRENT_KM'; payload: { vehicleId: string; km: number } }
  | { type: 'SET_TASKS'; payload: MaintenanceTask[] }
  | { type: 'UPSERT_TASK'; payload: MaintenanceTask }
  | { type: 'DELETE_TASK'; payload: string }
  | { type: 'MARK_TASK_DONE'; payload: { taskId: string; km: number; date: number } }
  | { type: 'SET_PARTS'; payload: SparePart[] }
  | { type: 'UPSERT_PART'; payload: SparePart }
  | { type: 'DELETE_PART'; payload: string }
  | { type: 'SET_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'SET_LOOKUP_CACHE'; payload: MaintenanceLookupResult[] }
  | { type: 'ADD_LOOKUP_RESULT'; payload: MaintenanceLookupResult }
  | { type: 'SET_SELECTED_VEHICLE'; payload: string | null }
  | { type: 'RECOMPUTE'; payload: { tasks: MaintenanceTask[]; parts: SparePart[] } }
  | { type: 'SET_SYNCING'; payload: boolean }
  | { type: 'SET_SYNC_MESSAGE'; payload: string | null }
  | { type: 'SHOW_TOAST'; payload: { message: string; kind?: ToastKind } }
  | { type: 'HIDE_TOAST' };

const initialState: State = {
  vehicles: [],
  tasks: [],
  parts: [],
  settings: DEFAULT_SETTINGS,
  lookupCache: [],
  selectedVehicleId: null,
  hydrated: false,
  syncing: false,
  lastSyncMessage: null,
  toast: null,
};

// ============================================================================
// HELPERS DE ESTADO
// ============================================================================

export function computeTaskStatus(
  task: { lastKm: number; intervalKm: number },
  currentKm: number,
  notifySoonKm: number
): 'ok' | 'soon' | 'overdue' {
  const nextKm = task.lastKm + task.intervalKm;
  const kmLeft = nextKm - currentKm;
  if (kmLeft <= 0) return 'overdue';
  if (kmLeft <= notifySoonKm) return 'soon';
  return 'ok';
}

export function computePartStatus(
  part: { installKm: number; intervalKm: number },
  currentKm: number,
  notifySoonKm: number
): 'ok' | 'soon' | 'overdue' {
  const nextKm = part.installKm + part.intervalKm;
  const kmLeft = nextKm - currentKm;
  if (kmLeft <= 0) return 'overdue';
  if (kmLeft <= notifySoonKm) return 'soon';
  return 'ok';
}

// ============================================================================
// REDUCER
// ============================================================================

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'HYDRATE':
      return { ...state, ...action.payload, hydrated: true };

    case 'ADD_VEHICLE': {
      const vehicles = [...state.vehicles, action.payload];
      return {
        ...state,
        vehicles,
        selectedVehicleId: state.selectedVehicleId ?? action.payload.id,
      };
    }

    case 'UPDATE_VEHICLE': {
      const prev = state.vehicles.find(v => v.id === action.payload.id);
      const usageChanged = !!prev && prev.usage !== action.payload.usage;

      if (!usageChanged) {
        return {
          ...state,
          vehicles: state.vehicles.map(v => (v.id === action.payload.id ? action.payload : v)),
        };
      }

      // Al cambiar el tipo de uso se recalcula la vida útil de todos los
      // repuestos y tareas de ese vehículo (particular ↔ taxi/delivery).
      const severe = action.payload.usage === 'severe';
      const parts = state.parts.map(p => {
        if (p.vehicleId !== action.payload.id) return p;
        const auto = autoCompletePart(p.commercialName, p.installKm, p.installDate, severe);
        if (!auto.matched || !auto.intervalKm || !auto.intervalMonths) return p;
        return {
          ...p,
          intervalKm: auto.intervalKm,
          intervalMonths: auto.intervalMonths,
          nextKm: p.installKm + auto.intervalKm,
          nextDate: p.installDate + auto.intervalMonths * MONTH_MS,
          updatedAt: Date.now(),
        };
      });
      const tasks = state.tasks.map(t => {
        if (t.vehicleId !== action.payload.id) return t;
        const def = defaultIntervalFor(t.category, severe);
        return {
          ...t,
          intervalKm: def.km,
          intervalMonths: def.months,
          nextKm: t.lastKm + def.km,
          nextDate: t.lastDate + def.months * MONTH_MS,
          updatedAt: Date.now(),
        };
      });

      return {
        ...state,
        vehicles: state.vehicles.map(v => (v.id === action.payload.id ? action.payload : v)),
        parts,
        tasks,
      };
    }

    case 'SET_VEHICLES':
      return {
        ...state,
        vehicles: action.payload,
        selectedVehicleId: action.payload[0]?.id ?? null,
      };

    case 'DELETE_VEHICLE': {
      const vehicles = state.vehicles.filter(v => v.id !== action.payload);
      return {
        ...state,
        vehicles,
        tasks: state.tasks.filter(t => t.vehicleId !== action.payload),
        parts: state.parts.filter(p => p.vehicleId !== action.payload),
        selectedVehicleId:
          state.selectedVehicleId === action.payload
            ? vehicles[0]?.id ?? null
            : state.selectedVehicleId,
      };
    }

    case 'SET_CURRENT_KM':
      return {
        ...state,
        vehicles: state.vehicles.map(v =>
          v.id === action.payload.vehicleId
            ? { ...v, currentKm: Math.round(action.payload.km), updatedAt: Date.now() }
            : v
        ),
      };

    case 'SET_TASKS':
      return { ...state, tasks: action.payload };

    case 'UPSERT_TASK':
      return {
        ...state,
        tasks: state.tasks.some(t => t.id === action.payload.id)
          ? state.tasks.map(t => (t.id === action.payload.id ? action.payload : t))
          : [...state.tasks, action.payload],
      };

    case 'DELETE_TASK':
      return { ...state, tasks: state.tasks.filter(t => t.id !== action.payload) };

    case 'MARK_TASK_DONE': {
      const { taskId, km, date } = action.payload;
      return {
        ...state,
        tasks: state.tasks.map(t =>
          t.id === taskId
            ? {
                ...t,
                lastKm: km,
                lastDate: date,
                nextKm: km + t.intervalKm,
                nextDate: date + t.intervalMonths * MONTH_MS,
                status: 'ok',
                // Registro real de la intervención: sin esto el botón "Hecho"
                // no dejaba rastro y el historial no tenía datos válidos.
                completedAt: date,
                // La tarea sale del plan activo y pasa al historial.
                // Volverá a aparecer cuando se acerque su próximo ciclo.
                completed: true,
                doneCount: (t.doneCount ?? 0) + 1,
                updatedAt: Date.now(),
              }
            : t
        ),
      };
    }

    case 'SET_PARTS':
      return { ...state, parts: action.payload };

    case 'UPSERT_PART':
      return {
        ...state,
        parts: state.parts.some(p => p.id === action.payload.id)
          ? state.parts.map(p => (p.id === action.payload.id ? action.payload : p))
          : [...state.parts, action.payload],
      };

    case 'DELETE_PART':
      return { ...state, parts: state.parts.filter(p => p.id !== action.payload) };

    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };

    case 'SET_LOOKUP_CACHE':
      return { ...state, lookupCache: action.payload };

    case 'ADD_LOOKUP_RESULT':
      return {
        ...state,
        lookupCache: [
          ...state.lookupCache.filter(r => r.vehicleKey !== action.payload.vehicleKey),
          action.payload,
        ],
      };

    case 'SET_SELECTED_VEHICLE':
      return { ...state, selectedVehicleId: action.payload };

    case 'RECOMPUTE':
      return { ...state, tasks: action.payload.tasks, parts: action.payload.parts };

    case 'SET_SYNCING':
      return { ...state, syncing: action.payload };

    case 'SET_SYNC_MESSAGE':
      return { ...state, lastSyncMessage: action.payload };

    case 'SHOW_TOAST':
      return {
        ...state,
        toast: {
          id: (state.toast?.id ?? 0) + 1,
          message: action.payload.message,
          kind: action.payload.kind ?? 'ok',
        },
      };

    case 'HIDE_TOAST':
      return { ...state, toast: null };

    default:
      return state;
  }
}

// ============================================================================
// PERSISTENCIA
// ============================================================================

async function persist(state: State) {
  try {
    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.vehicles, JSON.stringify(state.vehicles)),
      AsyncStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(state.tasks)),
      AsyncStorage.setItem(STORAGE_KEYS.parts, JSON.stringify(state.parts)),
      AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings)),
      AsyncStorage.setItem(STORAGE_KEYS.lookupCache, JSON.stringify(state.lookupCache)),
      AsyncStorage.setItem(STORAGE_KEYS.selectedVehicle, JSON.stringify(state.selectedVehicleId)),
    ]);
  } catch {}
}

// ============================================================================
// CONTEXT
// ============================================================================

interface AppContextValue {
  state: State;
  dispatch: React.Dispatch<Action>;
  connectivity: ConnectivityState;
  selectedVehicle: Vehicle | null;
  /** Refresca los intervalos online del vehículo seleccionado. */
  refreshOnline: (vehicleId?: string, force?: boolean) => Promise<MaintenanceLookupResult | null>;
  /** Genera el plan de mantenimiento (online primero) para un vehículo. */
  generatePlan: (vehicleId?: string) => Promise<{ added: number; source: string; online: boolean }>;
  /** Muestra un aviso efímero en pantalla. */
  showToast: (message: string, kind?: ToastKind) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const connectivity = useConnectivity();
  const netRef = useRef(connectivity);
  netRef.current = connectivity;

  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastNotifSignature = useRef<string>('');
  const lookupInFlight = useRef<Set<string>>(new Set());

  // ─── Hidratación ────────────────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [vehicles, tasks, parts, settings, lookup, selected] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.vehicles),
          AsyncStorage.getItem(STORAGE_KEYS.tasks),
          AsyncStorage.getItem(STORAGE_KEYS.parts),
          AsyncStorage.getItem(STORAGE_KEYS.settings),
          AsyncStorage.getItem(STORAGE_KEYS.lookupCache),
          AsyncStorage.getItem(STORAGE_KEYS.selectedVehicle),
        ]);
        if (!alive) return;
        const parsedVehicles: Vehicle[] = vehicles ? JSON.parse(vehicles) : [];
        const selectedId: string | null = selected ? JSON.parse(selected) : null;
        dispatch({
          type: 'HYDRATE',
          payload: {
            vehicles: parsedVehicles.map((v: any) => ({ usage: 'normal', ...v })),
            tasks: tasks ? JSON.parse(tasks) : [],
            parts: parts ? JSON.parse(parts) : [],
            settings: settings ? { ...DEFAULT_SETTINGS, ...JSON.parse(settings) } : DEFAULT_SETTINGS,
            lookupCache: lookup ? JSON.parse(lookup) : [],
            selectedVehicleId:
              selectedId && parsedVehicles.some(v => v.id === selectedId)
                ? selectedId
                : parsedVehicles[0]?.id ?? null,
          },
        });
      } catch {
        if (alive) dispatch({ type: 'HYDRATE', payload: {} });
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, []);

  // ─── Persistencia (debounced) ───────────────────────────────────────────
  useEffect(() => {
    if (!state.hydrated) return;
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => persist(state), 250);
    return () => {
      if (persistTimer.current) clearTimeout(persistTimer.current);
    };
  }, [
    state.hydrated,
    state.vehicles,
    state.tasks,
    state.parts,
    state.settings,
    state.lookupCache,
    state.selectedVehicleId,
  ]);

  // ─── Recálculo automático de estados (solo por kilometraje) ─────────────
  useEffect(() => {
    if (!state.hydrated) return;
    const { notifySoonKm } = state.settings;

    let changed = false;
    const tasks = state.tasks.map(t => {
      const vehicle = state.vehicles.find(v => v.id === t.vehicleId);
      const currentKm = vehicle?.currentKm ?? t.lastKm;
      const nextKm = t.lastKm + t.intervalKm;
      const status = computeTaskStatus(t, currentKm, notifySoonKm);
      const nextDate = t.lastDate + t.intervalMonths * MONTH_MS;

      // Una tarea completada vuelve al plan activo cuando su siguiente ciclo
      // se acerca: por kilometraje (ventana de aviso) o por fecha.
      if (t.completed) {
        const dueByKm = nextKm - currentKm <= notifySoonKm;
        const dueByDate = Date.now() >= nextDate - 30 * 24 * 60 * 60 * 1000;
        if (dueByKm || dueByDate) {
          changed = true;
          return { ...t, completed: false, nextKm, nextDate, status, updatedAt: Date.now() };
        }
        if (t.nextKm !== nextKm || t.nextDate !== nextDate || t.status !== status) {
          changed = true;
          return { ...t, nextKm, nextDate, status, updatedAt: Date.now() };
        }
        return t;
      }

      if (status !== t.status || nextKm !== t.nextKm) {
        changed = true;
        return { ...t, nextKm, nextDate, status, updatedAt: Date.now() };
      }
      return t;
    });

    const parts = state.parts.map(p => {
      const vehicle = state.vehicles.find(v => v.id === p.vehicleId);
      const currentKm = vehicle?.currentKm ?? p.installKm;
      const nextKm = p.installKm + p.intervalKm;
      const status = computePartStatus(p, currentKm, notifySoonKm);
      if (status !== p.status || nextKm !== p.nextKm) {
        changed = true;
        return { ...p, nextKm, nextDate: p.installDate + p.intervalMonths * MONTH_MS, status, updatedAt: Date.now() };
      }
      return p;
    });

    if (changed) dispatch({ type: 'RECOMPUTE', payload: { tasks, parts } });
  }, [
    state.hydrated,
    state.tasks,
    state.parts,
    state.vehicles,
    state.settings.notifySoonKm,
  ]);

  // ─── Notificaciones automáticas ─────────────────────────────────────────
  useEffect(() => {
    if (!state.hydrated) return;
    if (!state.settings.notificationsEnabled || !state.settings.autoNotifications) {
      lastNotifSignature.current = '';
      return;
    }

    const signature = JSON.stringify({
      s: state.settings.notifySoonKm,
      d: state.settings.notifySoonDays,
      t: state.tasks.map(t => [t.id, t.status, t.nextKm, t.nextDate]),
      p: state.parts.map(p => [p.id, p.status, p.nextKm, p.nextDate]),
    });

    if (signature === lastNotifSignature.current) return;
    lastNotifSignature.current = signature;

    const timer = setTimeout(async () => {
      try {
        await rescheduleNotifications({
          tasks: state.tasks,
          parts: state.parts,
          vehicles: state.vehicles,
          settings: state.settings,
          currentKm: state.vehicles.find(v => v.id === state.selectedVehicleId)?.currentKm ?? 0,
        });
      } catch {}
    }, 700);

    return () => clearTimeout(timer);
  }, [
    state.hydrated,
    state.tasks,
    state.parts,
    state.vehicles,
    state.settings,
    state.selectedVehicleId,
  ]);

  // ─── Tracking GPS automático (nivel app) ────────────────────────────────
  const selectedVehicle = useMemo(
    () => state.vehicles.find(v => v.id === state.selectedVehicleId) ?? null,
    [state.vehicles, state.selectedVehicleId]
  );

  useEffect(() => {
    if (!state.hydrated) return;
    if (!state.settings.useGpsTracking || !selectedVehicle) {
      stopKmTracking();
      return;
    }

    let cancelled = false;
    const start = async () => {
      const granted = await requestLocationPermissions();
      if (cancelled || !granted) return;
      await startKmTracking(selectedVehicle.id, selectedVehicle.currentKm, km => {
        dispatch({ type: 'SET_CURRENT_KM', payload: { vehicleId: selectedVehicle.id, km } });
      });
    };
    start();

    return () => {
      cancelled = true;
      stopKmTracking();
    };
  }, [
    state.hydrated,
    state.settings.useGpsTracking,
    selectedVehicle?.id,
  ]);

  // ─── Búsqueda online automática ─────────────────────────────────────────
  const refreshOnline = useCallback(
    async (vehicleId?: string, force = false): Promise<MaintenanceLookupResult | null> => {
      const id = vehicleId ?? state.selectedVehicleId;
      if (!id) return null;
      const vehicle = state.vehicles.find(v => v.id === id);
      if (!vehicle) return null;
      if (!force && !netRef.current.isInternetReachable) return null;
      if (lookupInFlight.current.has(id)) return null;

      lookupInFlight.current.add(id);
      dispatch({ type: 'SET_SYNCING', payload: true });
      try {
        const result = await lookupForVehicle(vehicle);
        dispatch({ type: 'ADD_LOOKUP_RESULT', payload: result });
        dispatch({
          type: 'SET_SYNC_MESSAGE',
          payload: result.online ? 'Datos actualizados desde internet' : 'Usando catálogo local (sin internet)',
        });
        return result;
      } catch {
        dispatch({ type: 'SET_SYNC_MESSAGE', payload: 'No se pudo actualizar desde internet' });
        return null;
      } finally {
        lookupInFlight.current.delete(id);
        dispatch({ type: 'SET_SYNCING', payload: false });
      }
    },
    [state.vehicles, state.selectedVehicleId]
  );

  // Refresca cuando vuelve la conexión
  useEffect(() => {
    if (!state.hydrated) return;
    if (!connectivity.isInternetReachable) return;
    if (!state.settings.autoLookup) return;
    if (!selectedVehicle) return;
    refreshOnline(selectedVehicle.id);
  }, [connectivity.isInternetReachable, state.hydrated, state.settings.autoLookup, selectedVehicle?.id]);

  // ─── Generación automática del plan ──────────────────────────────────────
  const generatePlan = useCallback(
    async (vehicleId?: string): Promise<{ added: number; source: string; online: boolean }> => {
      const id = vehicleId ?? state.selectedVehicleId;
      if (!id) return { added: 0, source: 'none', online: false };
      const vehicle = state.vehicles.find(v => v.id === id);
      if (!vehicle) return { added: 0, source: 'none', online: false };

      dispatch({ type: 'SET_SYNCING', payload: true });
      try {
        const result = await lookupForVehicle(vehicle);
        dispatch({ type: 'ADD_LOOKUP_RESULT', payload: result });

        const existing = state.tasks.filter(t => t.vehicleId === vehicle.id);
        const drafts: MaintenanceTaskLike[] = buildTasksFromRules(vehicle, result.rules, existing);

        const now = Date.now();
        for (const draft of drafts) {
          dispatch({
            type: 'UPSERT_TASK',
            payload: {
              ...draft,
              id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
              vehicleId: vehicle.id,
              createdAt: now,
              updatedAt: now,
            } as MaintenanceTask,
          });
        }

        dispatch({
          type: 'SET_SYNC_MESSAGE',
          payload: result.online
            ? `Plan generado con datos online (${drafts.length} tareas)`
            : `Plan generado con catálogo local (${drafts.length} tareas)`,
        });

        return { added: drafts.length, source: result.source, online: result.online };
      } catch {
        dispatch({ type: 'SET_SYNC_MESSAGE', payload: 'Error al generar el plan' });
        return { added: 0, source: 'none', online: false };
      } finally {
        dispatch({ type: 'SET_SYNCING', payload: false });
      }
    },
    [state.vehicles, state.tasks, state.selectedVehicleId]
  );

  const showToast = useCallback((message: string, kind: ToastKind = 'ok') => {
    dispatch({ type: 'SHOW_TOAST', payload: { message, kind } });
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({ state, dispatch, connectivity, selectedVehicle, refreshOnline, generatePlan, showToast }),
    [state, connectivity, selectedVehicle, refreshOnline, generatePlan, showToast]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

// ============================================================================
// SELECTORS
// ============================================================================

export function useVehicles() {
  const { state } = useApp();
  return state.vehicles;
}

export function useVehicle(id: string) {
  const { state } = useApp();
  return state.vehicles.find(v => v.id === id);
}

export function useTasks(vehicleId?: string) {
  const { state } = useApp();
  return vehicleId ? state.tasks.filter(t => t.vehicleId === vehicleId) : state.tasks;
}

/**
 * Tareas del plan ACTIVO (las que aún falta hacer).
 * Las completadas se archivan en el historial y no estorban la vista.
 */
export function useActiveTasks(vehicleId?: string) {
  const { state } = useApp();
  return useMemo(
    () =>
      (vehicleId ? state.tasks.filter(t => t.vehicleId === vehicleId) : state.tasks).filter(
        t => !t.completed
      ),
    [state.tasks, vehicleId]
  );
}

/** Tareas ya completadas (historial de mantenimiento). */
export function useCompletedTasks(vehicleId?: string) {
  const { state } = useApp();
  return useMemo(
    () =>
      (vehicleId ? state.tasks.filter(t => t.vehicleId === vehicleId) : state.tasks).filter(
        t => !!t.completed
      ),
    [state.tasks, vehicleId]
  );
}

export function useParts(vehicleId?: string) {
  const { state } = useApp();
  return vehicleId ? state.parts.filter(p => p.vehicleId === vehicleId) : state.parts;
}

export function useSettings() {
  const { state } = useApp();
  return state.settings;
}

export function useLookupCache() {
  const { state } = useApp();
  return state.lookupCache;
}

export function useHydrated() {
  const { state } = useApp();
  return state.hydrated;
}

export function useConnectivityState() {
  const { connectivity } = useApp();
  return connectivity;
}

/**
 * Índice de salud del vehículo: 0-100.
 * Pondera vencimientos (peso alto), próximos (medio) y cumplimiento.
 */
export function useVehicleHealth(vehicleId?: string) {
  const { state, selectedVehicle } = useApp();
  const id = vehicleId ?? selectedVehicle?.id;

  return useMemo(() => {
    if (!id) return { score: 0, overdue: 0, soon: 0, ok: 0, total: 0, label: 'Sin vehículo' };

    const tasks = state.tasks.filter(t => t.vehicleId === id && !t.completed);
    const parts = state.parts.filter(p => p.vehicleId === id);
    const all = [...tasks, ...parts];

    const overdue = all.filter(x => x.status === 'overdue').length;
    const soon = all.filter(x => x.status === 'soon').length;
    const ok = all.filter(x => x.status === 'ok').length;
    const total = all.length;

    if (total === 0) return { score: 100, overdue: 0, soon: 0, ok: 0, total: 0, label: 'Sin plan' };

    const penalty = overdue * 18 + soon * 6;
    const score = Math.max(0, Math.min(100, Math.round(100 - penalty)));

    const label =
      score >= 90 ? 'Excelente' : score >= 70 ? 'Bueno' : score >= 45 ? 'Atención' : 'Crítico';

    return { score, overdue, soon, ok, total, label };
  }, [id, state.tasks, state.parts]);
}
