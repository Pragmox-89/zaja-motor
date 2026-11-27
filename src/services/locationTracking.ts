/**
 * Servicio de tracking de kilometraje vía GPS (expo-location).
 *
 * Es context-free a propósito: el AppProvider lo orquestra para que el
 * tracking funcione en toda la app, no solo en una pantalla.
 */

import * as Location from 'expo-location';

let watchId: Location.LocationSubscription | null = null;
let lastKnownLocation: Location.LocationObject | null = null;
let accumulatedMeters = 0;
let baseKm = 0;
let activeVehicleId: string | null = null;
let updateCallback: ((km: number) => void) | null = null;
let permissionGranted = false;

export async function requestLocationPermissions(): Promise<boolean> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      permissionGranted = true;
      return true;
    }
    const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
    permissionGranted = bgStatus === 'granted';
    return permissionGranted;
  } catch {
    return false;
  }
}

export function hasLocationPermission() {
  return permissionGranted;
}

/**
 * Inicia el tracking. `initialKm` es el odómetro conocido al momento de
 * arrancar; se le suman los metros recorridos por GPS.
 */
export async function startKmTracking(
  vehicleId: string,
  initialKm: number,
  onKmUpdate: (km: number) => void
) {
  if (watchId) stopKmTracking();

  activeVehicleId = vehicleId;
  accumulatedMeters = 0;
  baseKm = initialKm;
  updateCallback = onKmUpdate;

  try {
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    lastKnownLocation = loc;
  } catch {
    lastKnownLocation = null;
  }

  try {
    watchId = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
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
          baseKm += addedKm;
          updateCallback(Math.round(baseKm));
          accumulatedMeters = 0;
        }
      }
    );
  } catch {
    watchId = null;
  }
}

export function stopKmTracking() {
  if (watchId) {
    try {
      watchId.remove();
    } catch {}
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

export function isTrackingVehicle(vehicleId: string | null | undefined) {
  return !!watchId && !!vehicleId && activeVehicleId === vehicleId;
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
  return (deg * Math.PI) / 180;
}
