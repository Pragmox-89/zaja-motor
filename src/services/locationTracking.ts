/**
 * Servicio de tracking de kilometraje vía GPS (expo-location).
 * Estima km recorridos en background y actualiza currentKm del vehículo.
 */

import * as Location from 'expo-location';
import { useApp } from '../context/AppContext';
import { useSettings, useVehicle } from '../context/AppContext';

let watchId: Location.LocationSubscription | null = null;
let lastKnownLocation: Location.LocationObject | null = null;
let accumulatedMeters = 0;
let activeVehicleId: string | null = null;
let updateCallback: ((km: number) => void) | null = null;

export async function requestLocationPermissions(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
    return bgStatus === 'granted';
  }
  return true;
}

export async function startKmTracking(
  vehicleId: string,
  initialKm: number,
  onKmUpdate: (km: number) => void
) {
  if (watchId) stopKmTracking();
  
  activeVehicleId = vehicleId;
  accumulatedMeters = 0;
  updateCallback = onKmUpdate;
  
  // Obtener ubicación inicial
  Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
    .then(loc => { lastKnownLocation = loc; })
    .catch(() => {});

  // Watch position
  watchId = await Location.watchPositionAsync(
    { 
      accuracy: Location.Accuracy.High, 
      timeInterval: 5000, 
      distanceInterval: 10,
    },
    (loc) => {
      if (!lastKnownLocation) {
        lastKnownLocation = loc;
        return;
      }
      const dist = haversineDistance(
        lastKnownLocation.coords.latitude,
        lastKnownLocation.coords.longitude,
        loc.coords.latitude,
        loc.coords.longitude
      );
      accumulatedMeters += dist;
      lastKnownLocation = loc;
      
      // Actualizar cada ~100 metros
      if (accumulatedMeters >= 100 && updateCallback) {
        const addedKm = accumulatedMeters / 1000;
        updateCallback(initialKm + addedKm);
        accumulatedMeters = 0;
      }
    }
  );
}

export function stopKmTracking() {
  if (watchId) {
    watchId.remove();
    watchId = null;
  }
  lastKnownLocation = null;
  accumulatedMeters = 0;
  activeVehicleId = null;
  updateCallback = null;
}

export function getCurrentKmEstimate(initialKm: number): number {
  return initialKm + accumulatedMeters / 1000;
}

// Haversine formula
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = 
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number) {
  return deg * (Math.PI / 180);
}

// Hook para componentes
export function useKmTracking(vehicleId: string | null) {
  const vehicle = useVehicle(vehicleId || '');
  const settings = useSettings();
  const { dispatch } = useApp();

  const start = async () => {
    if (!vehicle || !settings.useGpsTracking) return;
    const granted = await requestLocationPermissions();
    if (!granted) return;
    startKmTracking(vehicle.id, vehicle.currentKm, (km) => {
      dispatch({ type: 'SET_CURRENT_KM', payload: { vehicleId: vehicle.id, km } });
    });
  };

  const stop = () => stopKmTracking();

  return { start, stop, isTracking: !!watchId && activeVehicleId === vehicleId };
}