/** Tabs layout — Expo Router (respetando la barra de navegación de Android) */

import { Tabs } from 'expo-router';
import React from 'react';
import { Text, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../../theme/colors';

const ICONS: Record<string, string> = {
  index: '⌂',
  vehiculos: '▦',
  mantenimiento: '✧',
  repuestos: '◷',
  historial: '◔',
};

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 12 : 0);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.surface2,
          borderTopWidth: 1,
          borderTopColor: Colors.line,
          height: (Platform.OS === 'ios' ? 78 : 62) + bottomInset,
          paddingBottom: (Platform.OS === 'ios' ? 18 : 6) + bottomInset,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          ...Typography.captionBold,
          fontSize: 10.5,
          letterSpacing: 0.8,
          marginTop: 2,
        },
        tabBarIcon: ({ color, focused }) => (
          <Text
            style={{
              fontSize: focused ? 22 : 20,
              color,
              fontWeight: focused ? '800' : '600',
            }}
          >
            {ICONS[route.name] ?? '•'}
          </Text>
        ),
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Resumen' }} />
      <Tabs.Screen name="vehiculos" options={{ title: 'Vehículos' }} />
      <Tabs.Screen name="mantenimiento" options={{ title: 'Mantenimiento' }} />
      <Tabs.Screen name="repuestos" options={{ title: 'Repuestos' }} />
      <Tabs.Screen name="historial" options={{ title: 'Historial' }} />
    </Tabs>
  );
}
