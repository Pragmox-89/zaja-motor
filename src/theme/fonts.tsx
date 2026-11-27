import React from 'react';
import { Text, View, ActivityIndicator } from 'react-native';
import {
  useFonts as useInterFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { Colors } from './colors';
import { Typography } from './typography';

export function useAppFonts() {
  const [loaded, error] = useInterFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  return { loaded, error };
}

/** Bloquea el render hasta que las fuentes estén listas (evita flash de fallback) */
export function FontGate({ children }: { children: React.ReactNode }) {
  const { loaded, error } = useAppFonts();

  if (!loaded && !error) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={Colors.accent} size="large" />
        <Text style={{ ...Typography.eyebrow, color: Colors.textMuted, marginTop: 16 }}>
          Cargando Zaja Motor
        </Text>
      </View>
    );
  }

  return <>{children}</>;
}
