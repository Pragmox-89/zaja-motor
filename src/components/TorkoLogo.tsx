/** Logo TORKO — engranaje naranja en movimiento */

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text, TouchableOpacity } from 'react-native';
import { Colors } from '../theme/colors';

export function TorkoGear({
  size = 28,
  color = Colors.accent,
  /** duración de una vuelta completa (ms) */
  duration = 3200,
  onPress,
}: {
  size?: number;
  color?: string;
  duration?: number;
  onPress?: () => void;
}) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin, duration]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const content = (
    <Animated.Text
      style={{ fontSize: size, color, transform: [{ rotate }] }}
      accessibilityLabel="Logo Torko"
    >
      ⚙
    </Animated.Text>
  );

  if (!onPress) return content;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} hitSlop={10}>
      {content}
    </TouchableOpacity>
  );
}

/** Logo + nombre TORKO en línea (para barras de título). */
export function TorkoWordmark({
  size = 26,
  color = Colors.accent,
  titleColor = Colors.text,
}: {
  size?: number;
  color?: string;
  titleColor?: string;
}) {
  return (
    <>
      <TorkoGear size={size} color={color} />
      <Text
        style={{
          color: titleColor,
          fontSize: size * 0.72,
          fontWeight: '800',
          letterSpacing: 2,
          marginLeft: 8,
        }}
      >
        TORKO
      </Text>
    </>
  );
}
