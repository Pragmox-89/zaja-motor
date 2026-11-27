/**
 * Conectividad — detección automática de internet.
 *
 * Usa `expo-network` (módulo oficial de Expo) para saber si el dispositivo
 * tiene conexión real a internet (no solo Wi-Fi conectado) y expone reintentos
 * automáticos cuando la señal vuelve.
 */

import { useEffect, useRef, useState } from 'react';
import * as Network from 'expo-network';
import { pingInternet } from './apiClient';

export type ConnectionQuality = 'offline' | 'limited' | 'online';

export interface ConnectivityState {
  isConnected: boolean;
  isInternetReachable: boolean;
  type: Network.NetworkStateType | 'UNKNOWN';
  quality: ConnectionQuality;
  /** Última vez que se confirmó internet real (ping exitoso). */
  lastVerifiedAt: number | null;
  label: string;
}

function qualityLabel(type: Network.NetworkStateType | 'UNKNOWN', reachable: boolean): string {
  if (!reachable) return 'Sin internet';
  switch (type) {
    case Network.NetworkStateType.WIFI:
      return 'Wi-Fi';
    case Network.NetworkStateType.CELLULAR:
      return 'Datos móviles';
    case Network.NetworkStateType.ETHERNET:
      return 'Ethernet';
    case Network.NetworkStateType.VPN:
      return 'VPN';
    default:
      return 'En línea';
  }
}

/**
 * Hook de conectividad. Mantiene el estado actualizado y verifica internet
 * real con un ping periódico (solo si el sistema dice que hay red).
 */
export function useConnectivity(): ConnectivityState {
  const networkState = Network.useNetworkState();
  const [verified, setVerified] = useState<boolean | null>(null);
  const [lastVerifiedAt, setLastVerifiedAt] = useState<number | null>(null);
  const mounted = useRef(true);

  const connected = networkState.isConnected ?? false;
  const reachable = networkState.isInternetReachable ?? false;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Verificación real de internet (con backoff cuando no hay red)
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const verify = async () => {
      if (!mounted.current || cancelled) return;

      if (!connected) {
        setVerified(false);
        // Reintentar cada 15 s hasta que vuelva la señal
        timer = setTimeout(verify, 15000);
        return;
      }

      const ok = await pingInternet();
      if (cancelled || !mounted.current) return;
      setVerified(ok);
      if (ok) {
        setLastVerifiedAt(Date.now());
        timer = setTimeout(verify, 120000); // cada 2 min en línea
      } else {
        timer = setTimeout(verify, 30000); // hay red pero no internet
      }
    };

    verify();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [connected]);

  const isOnline = connected && (reachable || verified === true);

  return {
    isConnected: connected,
    isInternetReachable: isOnline,
    type: networkState.type ?? 'UNKNOWN',
    quality: isOnline ? 'online' : connected ? 'limited' : 'offline',
    lastVerifiedAt,
    label: qualityLabel(networkState.type ?? 'UNKNOWN', isOnline),
  };
}

/**
 * Ejecuta una acción apenas vuelva la conexión (o de inmediato si ya hay).
 * Ideal para reintentar búsquedas online que fallaron por sin señal.
 */
export function useWhenOnline(callback: () => void | Promise<void>, enabled = true) {
  const { isInternetReachable } = useConnectivity();
  const pending = useRef(false);
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!enabled) return;
    if (!isInternetReachable) {
      pending.current = true;
      return;
    }
    if (pending.current) {
      pending.current = false;
      cbRef.current?.();
    }
  }, [isInternetReachable, enabled]);
}

/**
 * Refresca periódicamente mientras hay internet. Se pausa solo si no hay red
 * y vuelve a activarse automáticamente cuando la señal regresa.
 */
export function useAutoRefresh(callback: () => void | Promise<void>, intervalMs = 300000, enabled = true) {
  const { isInternetReachable } = useConnectivity();
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!enabled || !isInternetReachable) return;
    const id = setInterval(() => {
      cbRef.current?.();
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled, isInternetReachable]);
}
