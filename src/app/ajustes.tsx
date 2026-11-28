/** Pantalla de Configuración — automatizaciones, permisos y datos */

import React, { useEffect, useState } from 'react';
import { Alert, Switch, View, Text, Linking } from 'react-native';
import { useApp, useSettings } from '../context/AppContext';
import {
  SafeArea,
  Screen,
  Section,
  Card,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  TopBar,
  Row,
  Col,
  Divider,
  Pill,
  ConnectionBadge,
} from '../components/UI';
import { Colors, Spacing, Typography } from '../theme/colors';
import {
  requestNotificationPermission,
  sendTestNotification,
  listScheduledNotifications,
} from '../services/notifications';
import { requestLocationPermissions } from '../services/locationTracking';
import { clearApiCache } from '../services/apiClient';

export default function SettingsScreen() {
  const { state, dispatch, connectivity } = useApp();
  const settings = useSettings();
  const [scheduledCount, setScheduledCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    listScheduledNotifications().then(list => {
      if (alive) setScheduledCount(list.length);
    });
    return () => {
      alive = false;
    };
  }, [state.tasks, state.parts, settings.notificationsEnabled]);

  const updateSetting = <K extends keyof typeof settings>(key: K, value: any) => {
    dispatch({ type: 'SET_SETTINGS', payload: { [key]: value } });
  };

  const handleToggleNotifications = async (value: boolean) => {
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Permiso denegado',
          'Activa las notificaciones en los ajustes del sistema para recibir recordatorios.'
        );
        return;
      }
    }
    updateSetting('notificationsEnabled', value);
  };

  const handleTestNotification = async () => {
    const granted = await requestNotificationPermission();
    if (!granted) {
      Alert.alert('Permiso denegado', 'Activa las notificaciones en los ajustes del sistema.');
      return;
    }
    await sendTestNotification();
    Alert.alert('Enviada', 'Revisa la bandeja de notificaciones del teléfono.');
  };

  const handleClearCache = () => {
    Alert.alert('Limpiar caché online', 'Se eliminarán los datos descargados de internet. ¿Continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Limpiar',
        style: 'destructive',
        onPress: async () => {
          await clearApiCache();
          Alert.alert('Caché limpiada', 'La próxima consulta descargará los datos de nuevo.');
        },
      },
    ]);
  };

  const handleReset = () => {
    Alert.alert(
      'Restablecer app',
      '¿Eliminar TODOS los datos (vehículos, mantenimientos, repuestos, ajustes)?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar todo',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'SET_TASKS', payload: [] });
            dispatch({ type: 'SET_PARTS', payload: [] });
            dispatch({ type: 'SET_VEHICLES', payload: [] });
            dispatch({
              type: 'SET_SETTINGS',
              payload: {
                notificationsEnabled: true,
                notifySoonKm: 500,
                notifySoonDays: 30,
                useGpsTracking: true,
                autoLookup: true,
                autoNotifications: true,
                dataSaver: false,
                theme: 'dark',
                unit: 'km',
              },
            });
          },
        },
      ]
    );
  };

  return (
    <SafeArea>
      <TopBar
        title="Ajustes"
        action={<ConnectionBadge online={connectivity.isInternetReachable} label={connectivity.label} />}
      />
      <Screen>
        {/* ─── Automatización ──────────────────────────────────────────── */}
        <Section title="Automatización">
          <Card>
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Col style={{ flex: 1 }}>
                <Text style={[Typography.bodyBold, { color: Colors.text }]}>Buscar intervalos online</Text>
                <Text style={[Typography.caption, { color: Colors.textMuted, marginTop: 2 }]}>
                  Consulta internet al abrir la app y cuando vuelve la señal
                </Text>
              </Col>
              <Switch
                value={settings.autoLookup}
                onValueChange={v => updateSetting('autoLookup', v)}
                thumbColor={Colors.accent}
                trackColor={{ false: Colors.line, true: Colors.accent }}
              />
            </Row>
            <Divider />
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Col style={{ flex: 1 }}>
                <Text style={[Typography.bodyBold, { color: Colors.text }]}>Reprogramar recordatorios</Text>
                <Text style={[Typography.caption, { color: Colors.textMuted, marginTop: 2 }]}>
                  Recalcula y programa las notificaciones con cada cambio
                </Text>
              </Col>
              <Switch
                value={settings.autoNotifications}
                onValueChange={v => updateSetting('autoNotifications', v)}
                thumbColor={Colors.accent}
                trackColor={{ false: Colors.line, true: Colors.accent }}
              />
            </Row>
            <Divider />
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Col style={{ flex: 1 }}>
                <Text style={[Typography.bodyBold, { color: Colors.text }]}>Kilometraje por GPS</Text>
                <Text style={[Typography.caption, { color: Colors.textMuted, marginTop: 2 }]}>
                  Suma los kilómetros recorridos con el GPS del teléfono
                </Text>
              </Col>
              <Switch
                value={settings.useGpsTracking}
                onValueChange={async v => {
                  if (v) {
                    const granted = await requestLocationPermissions();
                    if (!granted) {
                      Alert.alert(
                        'Permiso denegado',
                        'Activa el permiso de ubicación en los ajustes del sistema'
                      );
                      return;
                    }
                  }
                  updateSetting('useGpsTracking', v);
                }}
                thumbColor={Colors.accent}
                trackColor={{ false: Colors.line, true: Colors.accent }}
              />
            </Row>
          </Card>
        </Section>

        {/* ─── Notificaciones ──────────────────────────────────────────── */}
        <Section title="Notificaciones">
          <Card>
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Col style={{ flex: 1 }}>
                <Text style={[Typography.bodyBold, { color: Colors.text }]}>Recordatorios</Text>
                <Text style={[Typography.caption, { color: Colors.textMuted, marginTop: 2 }]}>
                  Avisos de mantenimiento y repuestos próximos
                </Text>
              </Col>
              <Switch
                value={settings.notificationsEnabled}
                onValueChange={handleToggleNotifications}
                thumbColor={Colors.accent}
                trackColor={{ false: Colors.line, true: Colors.accent }}
              />
            </Row>
            {scheduledCount !== null && (
              <>
                <Divider />
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>
                    PROGRAMADAS
                  </Text>
                  <Pill variant="accent">{scheduledCount}</Pill>
                </Row>
              </>
            )}
          </Card>

          {settings.notificationsEnabled && (
            <Card style={{ marginTop: Spacing.md }}>
              <Row style={{ gap: Spacing.md }}>
                <Col>
                  <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>AVISAR KM ANTES</Text>
                  <TextInputNumber
                    value={settings.notifySoonKm}
                    onChange={v => updateSetting('notifySoonKm', v)}
                    suffix="km"
                  />
                </Col>
                <Col>
                  <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>AVISAR DÍAS ANTES</Text>
                  <TextInputNumber
                    value={settings.notifySoonDays}
                    onChange={v => updateSetting('notifySoonDays', v)}
                    suffix="días"
                  />
                </Col>
              </Row>
              <SecondaryButton
                label="Enviar notificación de prueba"
                icon="🔔"
                onPress={handleTestNotification}
                style={{ marginTop: Spacing.md }}
              />
            </Card>
          )}
        </Section>

        {/* ─── Unidades ────────────────────────────────────────────────── */}
        <Section title="Unidades">
          <Card>
            <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[Typography.bodyBold, { color: Colors.text }]}>Unidad de distancia</Text>
              <Pill variant="accent">KILÓMETROS</Pill>
            </Row>
          </Card>
        </Section>

        {/* ─── Permisos ────────────────────────────────────────────────── */}
        <Section title="Permisos">
          <Card style={{ marginBottom: Spacing.md }}>
            <PrimaryButton
              label="Solicitar permiso de notificaciones"
              icon="🔔"
              onPress={requestNotificationPermission}
            />
          </Card>
          <Card>
            <PrimaryButton
              label="Solicitar permiso de ubicación"
              icon="📍"
              onPress={requestLocationPermissions}
            />
          </Card>
        </Section>

        {/* ─── Datos ───────────────────────────────────────────────────── */}
        <Section title="Datos">
          <Card style={{ marginBottom: Spacing.md }}>
            <GhostButton label="Limpiar caché de datos online" onPress={handleClearCache} />
          </Card>
          <Card style={{ marginBottom: Spacing.md }}>
            <GhostButton label="Restablecer toda la app (borrar datos)" onPress={handleReset} />
          </Card>
        </Section>

        {/* ─── Servicios Zaja ──────────────────────────────────────────── */}
        <Section title="¿Necesitas una app o página web?">
          <Card>
            <Text style={[Typography.h4, { color: Colors.accent }]}>
              Creamos aplicaciones y páginas web
            </Text>
            <Text style={[Typography.body, { color: Colors.textMuted, marginTop: Spacing.sm, lineHeight: 22 }]}>
              Esta aplicación fue desarrollada por nosotros. Si quieres una app para tu
              negocio, tu taller o tu proyecto — como esta, hecha a tu medida — escríbenos.
              Hacemos aplicaciones móviles, páginas web y sistemas a la medida, con
              presupuesto claro y entrega puntual.
            </Text>
            <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: Spacing.sm }]}>
              ATENCIÓN PERSONALIZADA · LIMA, PERÚ
            </Text>
            <PrimaryButton
              label="Escribir por WhatsApp"
              icon="💬"
              onPress={() => {
                const url =
                  'https://wa.me/51918417993?text=' +
                  encodeURIComponent(
                    'Hola, vi Zaja Motor y me interesa crear una aplicación o página web. ¿Podemos conversar?'
                  );
                Linking.openURL(url).catch(() =>
                  Alert.alert('Aviso', 'No se pudo abrir WhatsApp en este dispositivo.')
                );
              }}
              style={{ marginTop: Spacing.lg }}
            />
            <SecondaryButton
              label="Enviar correo"
              icon="✉"
              onPress={() => {
                const url =
                  'mailto:Pragmox.89@gmail.com?subject=' +
                  encodeURIComponent('Interés en crear una app o página web') +
                  '&body=' +
                  encodeURIComponent(
                    'Hola, vi Zaja Motor y me interesa crear una aplicación o página web.\n\nMi idea es la siguiente:\n\n'
                  );
                Linking.openURL(url).catch(() =>
                  Alert.alert('Aviso', 'No se pudo abrir el correo en este dispositivo.')
                );
              }}
              style={{ marginTop: Spacing.md }}
            />
          </Card>
        </Section>
      </Screen>
    </SafeArea>
  );
}

function TextInputNumber({
  value,
  onChange,
  suffix,
}: {
  value: number;
  onChange: (v: number) => void;
  suffix: string;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <View style={{ marginTop: Spacing.xs }}>
      <View
        style={{
          backgroundColor: Colors.surface2,
          borderWidth: 1,
          borderColor: Colors.line,
          borderRadius: 6,
          paddingHorizontal: Spacing.md,
          paddingVertical: Spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Text
          onPress={() => {
            const n = parseInt(text) || 0;
            setText(String(Math.max(0, n - 100)));
            onChange(Math.max(0, n - 100));
          }}
          suppressHighlighting
          style={{ fontSize: 20, fontWeight: '800', color: Colors.accent, paddingHorizontal: 6 }}
        >
          −
        </Text>
        <Text
          style={{
            ...Typography.h3,
            color: Colors.text,
            flex: 1,
            textAlign: 'center',
            fontVariant: ['tabular-nums'],
          }}
        >
          {text}
        </Text>
        <Text
          onPress={() => {
            const n = parseInt(text) || 0;
            setText(String(n + 100));
            onChange(n + 100);
          }}
          suppressHighlighting
          style={{ fontSize: 20, fontWeight: '800', color: Colors.accent, paddingHorizontal: 6 }}
        >
          +
        </Text>
      </View>
      <Text style={[Typography.caption, { color: Colors.textDim, marginTop: 4 }]}>{suffix}</Text>
    </View>
  );
}
