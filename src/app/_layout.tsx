/** Root layout — Expo Router */

import { Stack } from 'expo-router';
import { AppProvider } from '../context/AppContext';
import { SafeArea } from '../components/UI';
import { Colors } from '../theme/colors';
import React from 'react';

export default function RootLayout() {
  return (
    <AppProvider>
      <SafeArea style={{ flex: 1, backgroundColor: Colors.bg }}>
        <Stack
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="vehiculo" />
          <Stack.Screen name="mantenimiento" />
          <Stack.Screen name="repuesto" />
          <Stack.Screen name="ajustes" />
        </Stack>
      </SafeArea>
    </AppProvider>
  );
}