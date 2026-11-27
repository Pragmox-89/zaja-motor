/** Tabs layout — Expo Router */

import { Tabs } from 'expo-router';
import React from 'react';
import { Colors } from '../../theme/colors';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.surface2,
          borderTopWidth: 1,
          borderTopColor: Colors.line,
          height: 70,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Resumen',
          tabBarIcon: ({ focused }) => focused ? '⌂' : '⌂',
        }}
      />
      <Tabs.Screen
        name="vehiculos"
        options={{
          title: 'Vehículos',
          tabBarIcon: ({ focused }) => focused ? '▦' : '▦',
        }}
      />
      <Tabs.Screen
        name="mantenimiento"
        options={{
          title: 'Mantenimiento',
          tabBarIcon: ({ focused }) => focused ? '✧' : '✧',
        }}
      />
      <Tabs.Screen
        name="repuestos"
        options={{
          title: 'Repuestos',
          tabBarIcon: ({ focused }) => focused ? '◷' : '◷',
        }}
      />
    </Tabs>
  );
}