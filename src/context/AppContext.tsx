import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Vehicle,
  MaintenanceTask,
  SparePart,
  AppSettings,
  DEFAULT_SETTINGS,
  MaintenanceRule,
  MaintenanceLookupResult,
} from '../types';

const STORAGE_KEYS = {
  vehicles: 'zaja:vehicles:v1',
  tasks: 'zaja:tasks:v1',
  parts: 'zaja:parts:v1',
  settings: 'zaja:settings:v1',
  lookupCache: 'zaja:lookup:v1',
} as const;

type State = {
  vehicles: Vehicle[];
  tasks: MaintenanceTask[];
  parts: SparePart[];
  settings: AppSettings;
  lookupCache: MaintenanceLookupResult[];
  hydrated: boolean;
};

type Action =
  | { type: 'HYDRATE'; payload: Partial<State> }
  // Vehicles
  | { type: 'ADD_VEHICLE'; payload: Vehicle }
  | { type: 'UPDATE_VEHICLE'; payload: Vehicle }
  | { type: 'DELETE_VEHICLE'; payload: string }
  | { type: 'SET_CURRENT_KM'; payload: { vehicleId: string; km: number } }
  // Tasks
  | { type: 'SET_TASKS'; payload: MaintenanceTask[] }
  | { type: 'UPSERT_TASK'; payload: MaintenanceTask }
  | { type: 'DELETE_TASK'; payload: string }
  | { type: 'MARK_TASK_DONE'; payload: { taskId: string; km: number; date: number } }
  // Parts
  | { type: 'SET_PARTS'; payload: SparePart[] }
  | { type: 'UPSERT_PART'; payload: SparePart }
  | { type: 'DELETE_PART'; payload: string }
  // Settings
  | { type: 'SET_SETTINGS'; payload: Partial<AppSettings> }
  // Lookup cache
  | { type: 'SET_LOOKUP_CACHE'; payload: MaintenanceLookupResult[] }
  | { type: 'ADD_LOOKUP_RESULT'; payload: MaintenanceLookupResult };

const initialState: State = {
  vehicles: [],
  tasks: [],
  parts: [],
  settings: DEFAULT_SETTINGS,
  lookupCache: [],
  hydrated: false,
};

function reducer(state: State, action: Action): State {
  let nextState = state;
  switch (action.type) {
    case 'HYDRATE':
      nextState = { ...state, ...action.payload, hydrated: true };
      break;
    case 'ADD_VEHICLE':
      nextState = { ...state, vehicles: [...state.vehicles, action.payload] };
      break;
    case 'UPDATE_VEHICLE':
      nextState = {
        ...state,
        vehicles: state.vehicles.map(v => (v.id === action.payload.id ? action.payload : v)),
      };
      break;
    case 'DELETE_VEHICLE':
      nextState = {
        ...state,
        vehicles: state.vehicles.filter(v => v.id !== action.payload),
        tasks: state.tasks.filter(t => t.vehicleId !== action.payload),
        parts: state.parts.filter(p => p.vehicleId !== action.payload),
      };
      break;
    case 'SET_CURRENT_KM':
      nextState = {
        ...state,
        vehicles: state.vehicles.map(v =>
          v.id === action.payload.vehicleId ? { ...v, currentKm: action.payload.km, updatedAt: Date.now() } : v
        ),
      };
      break;
    case 'SET_TASKS':
      nextState = { ...state, tasks: action.payload };
      break;
    case 'UPSERT_TASK':
      nextState = {
        ...state,
        tasks: state.tasks.some(t => t.id === action.payload.id)
          ? state.tasks.map(t => (t.id === action.payload.id ? action.payload : t))
          : [...state.tasks, action.payload],
      };
      break;
    case 'DELETE_TASK':
      nextState = { ...state, tasks: state.tasks.filter(t => t.id !== action.payload) };
      break;
    case 'MARK_TASK_DONE': {
      const { taskId, km, date } = action.payload;
      nextState = {
        ...state,
        tasks: state.tasks.map(t =>
          t.id === taskId
            ? {
                ...t,
                lastKm: km,
                lastDate: date,
                nextKm: km + t.intervalKm,
                nextDate: date + t.intervalMonths * 30 * 24 * 60 * 60 * 1000,
                status: 'ok',
                updatedAt: Date.now(),
              }
            : t
        ),
      };
      break;
    }
    case 'SET_PARTS':
      nextState = { ...state, parts: action.payload };
      break;
    case 'UPSERT_PART':
      nextState = {
        ...state,
        parts: state.parts.some(p => p.id === action.payload.id)
          ? state.parts.map(p => (p.id === action.payload.id ? action.payload : p))
          : [...state.parts, action.payload],
      };
      break;
    case 'DELETE_PART':
      nextState = { ...state, parts: state.parts.filter(p => p.id !== action.payload) };
      break;
    case 'SET_SETTINGS':
      nextState = { ...state, settings: { ...state.settings, ...action.payload } };
      break;
    case 'SET_LOOKUP_CACHE':
      nextState = { ...state, lookupCache: action.payload };
      break;
    case 'ADD_LOOKUP_RESULT':
      nextState = {
        ...state,
        lookupCache: [
          ...state.lookupCache.filter(r => r.vehicleKey !== action.payload.vehicleKey),
          action.payload,
        ],
      };
      break;
  }
  // Persist async (fire-and-forget)
  persist(nextState);
  return nextState;
}

async function persist(state: State) {
  try {
    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.vehicles, JSON.stringify(state.vehicles)),
      AsyncStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(state.tasks)),
      AsyncStorage.setItem(STORAGE_KEYS.parts, JSON.stringify(state.parts)),
      AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings)),
      AsyncStorage.setItem(STORAGE_KEYS.lookupCache, JSON.stringify(state.lookupCache)),
    ]);
  } catch {}
}

const AppContext = createContext<{ state: State; dispatch: React.Dispatch<Action> } | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Hydrate on mount
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [vehicles, tasks, parts, settings, lookup] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.vehicles),
          AsyncStorage.getItem(STORAGE_KEYS.tasks),
          AsyncStorage.getItem(STORAGE_KEYS.parts),
          AsyncStorage.getItem(STORAGE_KEYS.settings),
          AsyncStorage.getItem(STORAGE_KEYS.lookupCache),
        ]);
        if (!alive) return;
        dispatch({
          type: 'HYDRATE',
          payload: {
            vehicles: vehicles ? JSON.parse(vehicles) : [],
            tasks: tasks ? JSON.parse(tasks) : [],
            parts: parts ? JSON.parse(parts) : [],
            settings: settings ? { ...DEFAULT_SETTINGS, ...JSON.parse(settings) } : DEFAULT_SETTINGS,
            lookupCache: lookup ? JSON.parse(lookup) : [],
          },
        });
      } catch {
        if (alive) dispatch({ type: 'HYDRATE', payload: {} });
      }
    };
    load();
    return () => { alive = false; };
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

// Selectors helpers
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