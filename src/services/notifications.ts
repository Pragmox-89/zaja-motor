/**
 * Servicio de notificaciones locales (expo-notifications).
 * Programa recordatorios de mantenimiento por km y tiempo.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { MaintenanceTask, SparePart, AppSettings } from '../types';
import { useApp } from '../context/AppContext';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return null;
  const token = (await Notifications.getExpoPushTokenAsync()).data;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('maintenance', {
      name: 'Mantenimiento',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#F5A623',
    });
  }
  return token;
}

function getTriggerKm(km: number, intervalKm: number, notifySoonKm: number) {
  // Notificar cuando falte notifySoonKm km
  return km + intervalKm - notifySoonKm;
}

function getTriggerDate(date: number, intervalMonths: number, notifySoonDays: number) {
  const next = date + intervalMonths * 30 * 24 * 60 * 60 * 1000;
  return next - notifySoonDays * 24 * 60 * 60 * 1000;
}

export async function scheduleMaintenanceNotifications(
  tasks: MaintenanceTask[],
  settings: AppSettings
) {
  if (!settings.notificationsEnabled) return;

  // Cancelar notificaciones previas de mantenimiento
  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = Date.now();
  for (const task of tasks) {
    if (task.status === 'overdue') {
      // Notificación inmediata para vencidos
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '⚠️ Mantenimiento vencido',
          body: `${task.name} está vencido. Programa tu cita.`,
          data: { type: 'maintenance', taskId: task.id, urgency: 'overdue' },
        },
        trigger: { seconds: 2, repeats: false } as any,
      });
    } else if (task.status === 'soon') {
      // Notificar por km (estimado via GPS) - requiere tracking activo
      // Por simplicidad, usamos trigger de tiempo aproximado
      const triggerDate = getTriggerDate(task.lastDate, task.intervalMonths, settings.notifySoonDays);
      if (triggerDate > now) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: '🔧 Mantenimiento próximo',
            body: `${task.name} pronto (≈${task.intervalKm} km / ${task.intervalMonths} meses).`,
            data: { type: 'maintenance', taskId: task.id, urgency: 'soon' },
          },
          trigger: { date: new Date(triggerDate) } as any,
        });
      }
    }
  }
}

export async function schedulePartNotifications(
  parts: SparePart[],
  settings: AppSettings
) {
  if (!settings.notificationsEnabled) return;

  const now = Date.now();
  for (const part of parts) {
    if (part.status === 'overdue') {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '⚠️ Repuesto vencido',
          body: `${part.commercialName} debe reemplazarse.`,
          data: { type: 'part', partId: part.id, urgency: 'overdue' },
        },
        trigger: { seconds: 3, repeats: false } as any,
      });
    } else if (part.status === 'soon') {
      const triggerDate = getTriggerDate(part.installDate, part.intervalMonths, settings.notifySoonDays);
      if (triggerDate > now) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: '🔧 Repuesto próximo',
            body: `${part.commercialName} pronto para cambio.`,
            data: { type: 'part', partId: part.id, urgency: 'soon' },
          },
          trigger: { date: new Date(triggerDate) } as any,
        });
      }
    }
  }
}

export async function cancelAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// Hook para usar en componentes
export function useNotifications() {
  const { state } = useApp();
  
  async function rescheduleAll() {
    await scheduleMaintenanceNotifications(state.tasks, state.settings);
    await schedulePartNotifications(state.parts, state.settings);
  }

  return { rescheduleAll, registerForPushNotifications };
}