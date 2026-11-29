/** AppTopBar — barra de marca TORKO presente en todas las pantallas.
 *
 *  [engranaje animado]  TORKO  ·  <Título de la pantalla>       [acciones]
 *                         Tu auto no avisa, Torko sí.
 *
 *  El engranaje es el botón de inicio: al pulsarlo vuelve al Resumen.
 */

import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Row } from './UI';
import { TorkoGear } from './TorkoLogo';
import { Colors, Spacing, Typography } from '../theme/colors';

export const BRAND_NAME = 'TORKO';
export const BRAND_SLOGAN = 'Tu auto no avisa, Torko sí.';

export function AppTopBar({
  title,
  subtitle,
  action,
}: {
  /** Título de la pantalla (opcional en el Resumen) */
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const router = useRouter();

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.line,
        backgroundColor: Colors.bg,
        gap: Spacing.sm,
      }}
    >
      <Row style={{ alignItems: 'center', gap: Spacing.sm, flex: 1 }}>
        <TorkoGear size={26} onPress={() => router.navigate('/')} />
        <View style={{ flex: 1, flexShrink: 1 }}>
          <Row style={{ alignItems: 'baseline', gap: 6 }}>
            <Text style={{ ...Typography.h2, color: Colors.text, letterSpacing: 2 }}>{BRAND_NAME}</Text>
            {title ? (
              <>
                <Text style={{ color: Colors.lineStrong, fontSize: 15 }}>|</Text>
                <Text
                  style={{ ...Typography.captionBold, color: Colors.textMuted, flexShrink: 1 }}
                  numberOfLines={1}
                >
                  {title}
                </Text>
              </>
            ) : null}
          </Row>
          <Text
            style={{
              ...Typography.caption,
              color: Colors.textDim,
              marginTop: 1,
              letterSpacing: 0.3,
            }}
            numberOfLines={1}
          >
            {BRAND_SLOGAN}
          </Text>
          {subtitle ? (
            <Text style={[Typography.caption, { color: Colors.textMuted, marginTop: 1 }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </Row>
      {action}
    </View>
  );
}
