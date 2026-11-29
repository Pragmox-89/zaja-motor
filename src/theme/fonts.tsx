/**
 * Fuentes + pantalla de carga Torko.
 *
 * Splash animado (mínimo 1.6 s) con el engranaje girando, el nombre
 * Torko y el slogan — respetando los encuadres del sistema.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Text, View, ActivityIndicator, Animated, Easing } from 'react-native';
import {
  useFonts as useInterFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { Colors, Typography } from './colors';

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

const MIN_SPLASH_MS = 1600;

/** Bloquea el render hasta que las fuentes estén listas; muestra el splash Torko. */
export function FontGate({ children }: { children: React.ReactNode }) {
  const { loaded, error } = useAppFonts();
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), MIN_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  if (!loaded && !error) {
    return <TorkoSplash />;
  }

  // Con fuentes listas, deja que el splash termine su ciclo mínimo
  if (!minElapsed) {
    return <TorkoSplash ready />;
  }

  return <>{children}</>;
}

function TorkoSplash({ ready = false }: { ready?: boolean }) {
  const spin = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 2400,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      })
    );
    loop.start();

    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(rise, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    return () => loop.stop();
  }, [spin, fade, rise]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: Colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
      }}
    >
      <Animated.View style={{ alignItems: 'center', opacity: fade, transform: [{ translateY: rise }] }}>
        {/* Engranaje girando — marca Torko */}
        <Animated.Text
          style={{
            fontSize: 96,
            color: Colors.accent,
            transform: [{ rotate }],
          }}
          accessibilityLabel="Torko"
        >
          ⚙
        </Animated.Text>

        {/* Nombre */}
        <Text
          style={{
            ...Typography.display,
            fontSize: 44,
            color: Colors.text,
            letterSpacing: 4,
            marginTop: 20,
          }}
        >
          TORKO
        </Text>

        {/* Slogan */}
        <Text
          style={{
            ...Typography.caption,
            color: Colors.textMuted,
            marginTop: 8,
            textAlign: 'center',
            letterSpacing: 0.3,
          }}
        >
          Tu auto no avisa, Torko sí.
        </Text>

        {/* Carga discreta (solo mientras realmente carga) */}
        {!ready && (
          <View style={{ position: 'absolute', bottom: -72 }}>
            <ActivityIndicator color={Colors.accent} size="small" />
          </View>
        )}
      </Animated.View>
    </View>
  );
}
