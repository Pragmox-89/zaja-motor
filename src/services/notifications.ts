/**
 * Servicio de notificaciones locales (expo-notifications).
 *
 * Los recordatorios se programan SOLOS:
 *  - se recalculan cada vez que cambian tareas, repuestos, km o ajustes
 *  - los vencidos generan aviso inmediato
 *  - los próximos generan aviso diario (a las 09:00) porque el kilometraje
 *    no puede disparar notificaciones por sí solo (se evalúa al abrir la app)
 *  - los que vencen por fecha usan un trigger exacto (DATE)
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { MaintenanceTask, SparePart, AppSettings, Vehicle } from '../types';

const CHANNEL_MAINTENANCE = 'maintenance';
const CHANNEL_PARTS = 'parts';
const DAILY_HOUR = 9;
const DAILY_MINUTE = 0;
const MAX_SCHEDULED = 12;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowAlert: true,
  }),
});

let channelsReady: Promise<void> | null = null;

async function ensureChannels() {
  if (Platform.OS !== 'android') return;
  if (!channelsReady) {
    channelsReady = (async () => {
      try {
        await Notifications.setNotificationChannelAsync(CHANNEL_MAINTENANCE, {
          name: 'Mantenimiento',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#F5A623',
          sound: 'default',
        });
        await Notifications.setNotificationChannelAsync(CHANNEL_PARTS, {
          name: 'Repuestos',
          importance: Notifications.AndroidImportance.DEFAULT,
          vibrationPattern: [0, 200],
          lightColor: '#F5A623',
          sound: 'default',
        });
      } catch {}
    })();
  }
  return channelsReady;
}

export async function registerForPushNotifications(): Promise<string | null> {
  if (Platform.OS === 'web') return null; // no soportado en web
  await ensureChannels();
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return null;
  try {
    const token = (await Notifications.getExpoPushTokenAsync()).data;
    return token;
  } catch {
    return null;
  }
}

/** Pide permisos de notificaciones locales (sin token push). */
export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false; // no soportado en web
  await ensureChannels();
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

// ============================================================================
// CÁLCULO DE TRIGGERS
// ============================================================================

export function daysBetween(a: number, b: number) {
  return Math.ceil((a - b) / (24 * 60 * 60 * 1000));
}

/** Fecha del aviso por tiempo: nextDate menos los días de anticipación. */
export function getTriggerDate(date: number, intervalMonths: number, notifySoonDays: number) {
  const next = date + intervalMonths * 30 * 24 * 60 * 60 * 1000;
  return next - notifySoonDays * 24 * 60 * 60 * 1000;
}

/** Fecha en la que el próximo cambio vence por calendario. */
export function getNextDate(lastDate: number, intervalMonths: number) {
  return lastDate + intervalMonths * 30 * 24 * 60 * 60 * 1000;
}

/** Triggers tipados del SDK 58 */
function dailyTrigger(hour = DAILY_HOUR, minute = DAILY_MINUTE): Notifications.DailyTriggerInput {
  return {
    type: Notifications.SchedulableTriggerInputTypes.DAILY,
    hour,
    minute,
    channelId: CHANNEL_MAINTENANCE,
  };
}

function dateTrigger(date: Date): Notifications.DateTriggerInput {
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date,
    channelId: CHANNEL_MAINTENANCE,
  };
}

function oneOffTrigger(seconds: number): Notifications.TimeIntervalTriggerInput {
  return {
    type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
    seconds,
    channelId: CHANNEL_MAINTENANCE,
  };
}

// ============================================================================
// PROGRAMACIÓN
// ============================================================================

export interface NotificationContext {
  tasks: MaintenanceTask[];
  parts: SparePart[];
  vehicles: Vehicle[];
  settings: AppSettings;
  currentKm: number;
}

function vehicleLabel(vehicles: Vehicle[], vehicleId: string) {
  const v = vehicles.find(x => x.id === vehicleId);
  return v ? `${v.brand} ${v.model} (${v.plate})` : '';
}

/**
 * Reprograma TODOS los recordatorios.
 * Cancela los anteriores y crea los nuevos según el estado actual.
 */
export async function rescheduleNotifications(ctx: NotificationContext): Promise<number> {
  const { tasks, parts, vehicles, settings } = ctx;
  if (!settings.notificationsEnabled) {
    await cancelAllNotifications();
    return 0;
  }

  await ensureChannels();

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}

  const now = Date.now();
  let scheduled = 0;

  // Las tareas completadas viven en el historial: no generan avisos.
  const activeTasks = tasks.filter(t => !t.completed);

  const overdueTasks = activeTasks.filter(t => t.status === 'overdue');
  const overdueParts = parts.filter(p => p.status === 'overdue');
  const soonTasks = activeTasks.filter(t => t.status === 'soon');
  const soonParts = parts.filter(p => p.status === 'soon');

  // ─── Vencidos: aviso inmediato ───────────────────────────────────────────
  if (overdueTasks.length) {
    const t = overdueTasks[0];
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '⚠️ Mantenimiento vencido',
          body: `${t.name} está vencido. ${vehicleLabel(vehicles, t.vehicleId)}`.trim(),
          data: { type: 'maintenance', taskId: t.id, url: '/mantenimiento' },
          color: '#E86F5A',
          sound: 'default',
        },
        trigger: oneOffTrigger(3),
      });
      scheduled++;
    } catch {}
  }

  if (overdueParts.length) {
    const p = overdueParts[0];
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '⚠️ Repuesto vencido',
          body: `${p.commercialName} debe reemplazarse. ${vehicleLabel(vehicles, p.vehicleId)}`.trim(),
          data: { type: 'part', partId: p.id, url: '/repuestos' },
          color: '#E86F5A',
          sound: 'default',
        },
        trigger: oneOffTrigger(6),
      });
      scheduled++;
    } catch {}
  }

  // ─── Próximos: aviso diario (el km se evalúa al abrir la app) ───────────
  const totalSoon = soonTasks.length + soonParts.length;

  if (totalSoon > 0) {
    const firstTask = soonTasks[0];
    const firstPart = soonParts[0];
    const detail = firstTask
      ? firstTask.name
      : firstPart
        ? firstPart.commercialName
        : 'mantenimiento';

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔧 Mantenimiento próximo',
          body: `Revisa ${detail}${totalSoon > 1 ? ` y ${totalSoon - 1} más` : ''}.`,
          data: { type: 'soon', url: '/mantenimiento' },
          color: '#F5A623',
          sound: 'default',
        },
        trigger: dailyTrigger(),
      });
      scheduled++;
    } catch {}
  }

  // ─── Avisos por fecha (exactos) ─────────────────────────────────────────
  const datedSoon = soonTasks
    .map(t => ({ t, date: getNextDate(t.lastDate, t.intervalMonths) - settings.notifySoonDays * 86400000 }))
    .filter(x => x.date > now)
    .sort((a, b) => a.date - b.date)
    .slice(0, 4);
  for (const { t, date } of datedSoon) {
    if (scheduled >= MAX_SCHEDULED) break;
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔧 Servicio programado',
          body: `${t.name} — toca revisión según calendario.`,
          data: { type: 'maintenance', taskId: t.id, url: '/mantenimiento' },
          color: '#F5A623',
          sound: 'default',
        },
        trigger: dateTrigger(new Date(date)),
      });
      scheduled++;
    } catch {}
  }

  const datedSoonParts = soonParts
    .map(p => ({ p, date: getNextDate(p.installDate, p.intervalMonths) - settings.notifySoonDays * 86400000 }))
    .filter(x => x.date > now)
    .sort((a, b) => a.date - b.date)
    .slice(0, 4);

  for (const { p, date } of datedSoonParts) {
    if (scheduled >= MAX_SCHEDULED) break;
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔧 Repuesto por cambiar',
          body: `${p.commercialName} — toca cambio según calendario.`,
          data: { type: 'part', partId: p.id, url: '/repuestos' },
          color: '#F5A623',
          sound: 'default',
        },
        trigger: dateTrigger(new Date(date)),
      });
      scheduled++;
    } catch {}
  }

  // ─── Aviso diario de mantenimiento al día (control de operación) ─────────
  if (overdueTasks.length === 0 && overdueParts.length === 0 && totalSoon === 0 && activeTasks.length + parts.length > 0) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '⚙️ Torko',
          body: 'Tu vehículo está al día. Revisa el kilometraje y el plan.',
          data: { type: 'summary', url: '/' },
          color: '#F5A623',
        },
        trigger: dailyTrigger(10, 0),
      });
      scheduled++;
    } catch {}
  }

  return scheduled;
}

/** Versiones de compatibilidad (mantienen la API anterior). */
export async function scheduleMaintenanceNotifications(
  tasks: MaintenanceTask[],
  settings: AppSettings,
  parts: SparePart[] = [],
  vehicles: Vehicle[] = []
) {
  const currentKm = vehicles.length ? vehicles[0].currentKm : 0;
  return rescheduleNotifications({ tasks, parts, vehicles, settings, currentKm });
}

export async function schedulePartNotifications(
  parts: SparePart[],
  settings: AppSettings,
  tasks: MaintenanceTask[] = [],
  vehicles: Vehicle[] = []
) {
  return rescheduleNotifications({ tasks, parts, vehicles, settings, currentKm: 0 });
}

export async function cancelAllNotifications() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
}

export async function listScheduledNotifications() {
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch {
    return [];
  }
}

/** Envía una notificación de prueba inmediata. */
export async function sendTestNotification() {
  if (Platform.OS === 'web') return; // no soportado en web
  await ensureChannels();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '⚙️ Torko',
      body: 'Las notificaciones funcionan correctamente.',
      color: '#F5A623',
      sound: 'default',
      data: { type: 'test' },
    },
    trigger: oneOffTrigger(2),
  });
}
