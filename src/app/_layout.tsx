/** Root layout — fuentes, notificaciones y navegación */

import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '../context/AppContext';
import { SafeArea } from '../components/UI';
import { ToastHost } from '../components/Toast';
import { FontGate } from '../theme/fonts';
import { useNotificationNavigation } from '../hooks/useNotificationNavigation';
import { Colors } from '../theme/colors';

export default function RootLayout() {
  useNotificationNavigation();

  return (
    <SafeAreaProvider>
      <AppProvider>
        <FontGate>
          <SafeArea style={{ flex: 1, backgroundColor: Colors.bg }}>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Colors.bg },
                animation: 'fade',
              }}
            >
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="vehiculo" />
              <Stack.Screen name="tarea" />
              <Stack.Screen name="repuesto" />
              <Stack.Screen name="ajustes" />
            </Stack>
            <ToastHost />
          </SafeArea>
        </FontGate>
      </AppProvider>
    </SafeAreaProvider>
  );
}
