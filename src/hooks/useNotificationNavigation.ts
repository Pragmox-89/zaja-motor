/** Hook: navegación por notificación (deep link interno) */

import { useEffect } from 'react';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';

export function useNotificationNavigation() {
  useEffect(() => {
    const redirect = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const url = response.notification.request.content.data?.url;
      if (typeof url === 'string' && url) {
        router.push(url as any);
        Notifications.clearLastNotificationResponse();
      }
    };

    const last = Notifications.getLastNotificationResponse();
    if (last?.notification) redirect(last);

    const sub = Notifications.addNotificationResponseReceivedListener(response => redirect(response));
    return () => sub.remove();
  }, []);
}
