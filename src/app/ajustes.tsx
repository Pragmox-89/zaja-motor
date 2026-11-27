/** Pantalla de Configuración */

import React from 'react';
import { Alert, Switch, View, Text } from 'react-native';
import { useApp, useSettings } from '../context/AppContext';
import { SafeArea, Screen, Section, Card, PrimaryButton, GhostButton, TopBar, Row, Col, Input } from '../components/UI';
import { Colors, Spacing, Typography } from '../theme/colors';
import { registerForPushNotifications } from '../services/notifications';
import { requestLocationPermissions } from '../services/locationTracking';

export default function SettingsScreen() {
  const { state, dispatch } = useApp();
  const settings = useSettings();

  const updateSetting = <K extends keyof typeof settings>(key: K, value: any) => {
    dispatch({ type: 'SET_SETTINGS', payload: { [key]: value } });
  };

  const handleClearAll = () => {
    Alert.alert('Restablecer app', '¿Eliminar TODOS los datos (vehículos, mantenimientos, repuestos, ajustes)?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar todo', style: 'destructive', onPress: () => {
        dispatch({ type: 'SET_TASKS', payload: [] });
        dispatch({ type: 'SET_PARTS', payload: [] });
        dispatch({ type: 'SET_SETTINGS', payload: { notificationsEnabled: true, notifySoonKm: 500, notifySoonDays: 30, useGpsTracking: true, theme: 'dark', unit: 'km' } });
      }},
    ]);
  };

  return (
    <SafeArea>
      <TopBar title="Ajustes" />
      <Screen>
        <Section title="Notificaciones">
          <Card>
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Col>
                <Text style={{ ...Typography.body, color: Colors.text }}>Recordatorios de mantenimiento</Text>
                <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Activa/desactiva notificaciones locales</Text>
              </Col>
              <Switch
                value={settings.notificationsEnabled}
                onValueChange={v => updateSetting('notificationsEnabled', v)}
                thumbColor={Colors.accent}
                trackColor={{ false: Colors.line, true: Colors.accent }}
              />
            </Row>
          </Card>
          {settings.notificationsEnabled && (
            <Card style={{ marginTop: Spacing.md }}>
              <Row style={{ gap: Spacing.md }}>
                <Col>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Avisar km antes</Text>
                  <Input value={settings.notifySoonKm.toString()} onChangeText={t => updateSetting('notifySoonKm', parseInt(t) || 500)} keyboardType="numeric" style={{ marginTop: Spacing.xs }} />
                </Col>
                <Col>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Avisar días antes</Text>
                  <Input value={settings.notifySoonDays.toString()} onChangeText={t => updateSetting('notifySoonDays', parseInt(t) || 30)} keyboardType="numeric" style={{ marginTop: Spacing.xs }} />
                </Col>
              </Row>
            </Card>
          )}
        </Section>

        <Section title="Tracking GPS">
          <Card>
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Col>
                <Text style={{ ...Typography.body, color: Colors.text }}>Kilometraje automático</Text>
                <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Usa GPS para estimar km recorridos</Text>
              </Col>
              <Switch
                value={settings.useGpsTracking}
                onValueChange={async v => {
                  if (v) {
                    const granted = await requestLocationPermissions();
                    if (!granted) {
                      Alert.alert('Permiso denegado', 'Activa el permiso de ubicación en ajustes del sistema');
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

        <Section title="Unidades">
          <Card>
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Col>
                <Text style={{ ...Typography.body, color: Colors.text }}>Unidad de distancia</Text>
                <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Kilómetros (Perú)</Text>
              </Col>
              <Text style={{ ...Typography.body, color: Colors.accent }}>km</Text>
            </Row>
          </Card>
        </Section>

        <Section title="Permisos">
          <Card style={{ marginBottom: Spacing.md }}>
            <PrimaryButton label="Solicitar permiso de notificaciones" onPress={registerForPushNotifications} />
          </Card>
          <Card style={{ marginBottom: Spacing.md }}>
            <PrimaryButton label="Solicitar permiso de ubicación" onPress={requestLocationPermissions} />
          </Card>
        </Section>

        <Section title="Datos">
          <Card style={{ marginBottom: Spacing.md }}>
            <GhostButton label="Restablecer toda la app (borrar datos)" onPress={handleClearAll} />
          </Card>
        </Section>

        <Section title="Acerca de">
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ ...Typography.body, color: Colors.text }}>Versión</Text>
              <Text style={{ ...Typography.caption, color: Colors.textMuted }}>1.0.0 (MVP)</Text>
            </Row>
            <Row style={{ justifyContent: 'space-between', marginTop: Spacing.xs }}>
              <Text style={{ ...Typography.body, color: Colors.text }}>Stack</Text>
              <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Expo SDK 58 · React Native · TypeScript</Text>
            </Row>
            <Row style={{ justifyContent: 'space-between', marginTop: Spacing.xs }}>
              <Text style={{ ...Typography.body, color: Colors.text }}>Fuente de intervalos</Text>
              <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Dataset local + APIs automotrices (futuro)</Text>
            </Row>
          </Card>
        </Section>
      </Screen>
    </SafeArea>
  );
}