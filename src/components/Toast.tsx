/** Toast — aviso efímero de confirmación sobre la UI (parte inferior, sobre la nav) */

import React, { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { Colors, Spacing, Typography } from '../theme/colors';

const KIND_COLORS = {
  ok: Colors.ok,
  error: Colors.danger,
  info: Colors.accent,
} as const;

const KIND_ICONS = {
  ok: '✓',
  error: '!',
  info: 'i',
} as const;

export function ToastHost() {
  const { state, dispatch } = useApp();
  const insets = useSafeAreaInsets();
  const toast = state.toast;

  const anim = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!toast) return;

    // Reinicia la animación en cada aviso (incluso si el texto se repite).
    anim.setValue(0);
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: true,
      damping: 16,
      stiffness: 190,
      mass: 0.8,
    }).start();

    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => dispatch({ type: 'HIDE_TOAST' }), 2600);

    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [toast, anim, dispatch]);

  if (!toast) return null;

  const accent = KIND_COLORS[toast.kind];

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: Spacing.md,
        right: Spacing.md,
        // por encima de la barra de pestañas (62px + safe area)
        bottom: insets.bottom + 78,
        alignItems: 'center',
      }}
    >
      <Animated.View
        style={{
          opacity: anim,
          transform: [
            { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
            { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
          ],
          backgroundColor: Colors.surface,
          borderColor: accent,
          borderWidth: 1,
          borderRadius: 14,
          paddingVertical: Spacing.sm + 2,
          paddingHorizontal: Spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.sm,
          maxWidth: 520,
          shadowColor: '#000',
          shadowOpacity: 0.35,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }}
      >
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: Colors.bg, fontWeight: '900', fontSize: 13 }}>{KIND_ICONS[toast.kind]}</Text>
        </View>
        <Text style={[Typography.bodyBold, { color: Colors.text, flexShrink: 1 }]} numberOfLines={2}>
          {toast.message}
        </Text>
      </Animated.View>
    </View>
  );
}
