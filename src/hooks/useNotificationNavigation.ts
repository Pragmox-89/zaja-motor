/** Hook: navegación por notificación (deep link interno) — solo nativo */

import { useEffect } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';

export function useNotificationNavigation() {
  useEffect(() => {
    if (Platform.OS === 'web') return; // expo-notifications no existe en web
    const redirect = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const url = response.notification.request.content.data?.url;
      if (typeof url === 'string' && url) {
        router.push(url as any);
        Notifications.clearLastNotificationResponse();
      }
    };

    try {
      const last = Notifications.getLastNotificationResponse();
      if (last?.notification) redirect(last);
    } catch {}

    const sub = Notifications.addNotificationResponseReceivedListener(response => redirect(response));
    return () => sub.remove();
  }, []);
}
