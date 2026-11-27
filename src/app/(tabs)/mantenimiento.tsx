/** Mantenimiento — Lista de tareas con estados */

import React, { useEffect, useState } from 'react';
import { Alert, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp, useVehicles, useTasks } from '../../context/AppContext';
import { useMaintenanceLookup } from '../../services/maintenanceLookup';
import { SafeArea, Screen, Section, Card, PrimaryButton, SecondaryButton, GhostButton, Pill, GearIcon, TopBar, Row, Col, Divider } from '../../components/UI';
import { Colors, Spacing, Typography } from '../../theme/colors';
import { formatKm, formatDate, getTaskStatus, generateId } from '../../utils/helpers';
import { MAINTENANCE_CATEGORIES_LABELS } from '../../types';

export default function MantenimientoScreen() {
  const router = useRouter();
  const { state, dispatch } = useApp();
  const vehicles = useVehicles();
  const tasks = useTasks();
  const { fetchRules } = useMaintenanceLookup();
  const settings = state.settings;

  const [selectedVehicleId, setSelectedVehicleId] = useState(vehicles[0]?.id || '');
  const [showGenerate, setShowGenerate] = useState(false);
  const [generating, setGenerating] = useState(false);

  const vehicle = vehicles.find(v => v.id === selectedVehicleId);
  const vehicleTasks = tasks.filter(t => t.vehicleId === selectedVehicleId);

  useEffect(() => {
    if (!vehicle) return;
    const now = Date.now();
    vehicleTasks.forEach(t => {
      const nextKm = t.lastKm + t.intervalKm;
      const nextDate = t.lastDate + t.intervalMonths * 30 * 24 * 60 * 60 * 1000;
      const status = getTaskStatus(t, vehicle.currentKm, settings.notifySoonKm, settings.notifySoonDays);
      if (status !== t.status || nextKm !== t.nextKm || nextDate !== t.nextDate) {
        dispatch({ type: 'UPSERT_TASK', payload: { ...t, nextKm, nextDate, status, updatedAt: Date.now() } });
      }
    });
  }, [vehicle?.currentKm, settings.notifySoonKm, settings.notifySoonDays]);

  const handleGenerateRules = async () => {
    if (!vehicle) return;
    setGenerating(true);
    try {
      const result = await fetchRules(vehicle.brand, vehicle.model, vehicle.year, vehicle.vin);
      const now = Date.now();
      for (const rule of result.rules) {
        const exists = vehicleTasks.some(t => t.category === rule.category);
        if (!exists) {
          dispatch({
            type: 'UPSERT_TASK',
            payload: {
              id: generateId(),
              vehicleId: vehicle.id,
              category: rule.category,
              name: rule.name,
              intervalKm: rule.intervalKm,
              intervalMonths: rule.intervalMonths,
              lastKm: vehicle.currentKm,
              lastDate: now,
              nextKm: vehicle.currentKm + rule.intervalKm,
              nextDate: now + rule.intervalMonths * 30 * 24 * 60 * 60 * 1000,
              status: 'ok',
              createdAt: now,
              updatedAt: now,
            },
          });
        }
      }
      setShowGenerate(false);
    } catch (e) {
      Alert.alert('Error', 'No se pudieron obtener las reglas');
    } finally {
      setGenerating(false);
    }
  };

  const handleMarkDone = (task: any) => {
    Alert.alert('Marcar como realizado', `¿Confirmar "${task.name}" a los ${formatKm(vehicle?.currentKm || 0)} km?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', onPress: () => dispatch({ type: 'MARK_TASK_DONE', payload: { taskId: task.id, km: vehicle!.currentKm, date: Date.now() } }) },
    ]);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Eliminar', '¿Eliminar esta tarea de mantenimiento?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => dispatch({ type: 'DELETE_TASK', payload: id }) },
    ]);
  };

  const grouped = {
    overdue: vehicleTasks.filter(t => t.status === 'overdue'),
    soon: vehicleTasks.filter(t => t.status === 'soon'),
    ok: vehicleTasks.filter(t => t.status === 'ok'),
  };

  if (!vehicle) {
    return (
      <SafeArea>
        <Screen>
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <GearIcon size={48} />
            <Text style={{ ...Typography.h2, color: Colors.text, marginTop: Spacing.md }}>Sin vehículo seleccionado</Text>
            <Text style={{ ...Typography.body, color: Colors.textMuted, marginTop: Spacing.xs, textAlign: 'center' }}>
              Ve a la pestaña Vehículos para agregar uno.
            </Text>
          </Card>
        </Screen>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <TopBar title="Mantenimiento" action={
        <TouchableOpacity onPress={() => setShowGenerate(true)}>
          <Text style={{ ...Typography.button, color: Colors.accent }}>⟳</Text>
        </TouchableOpacity>
      } />
      <Screen>
        {vehicles.length > 1 && (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.lg }}>
            <GearIcon size={24} />
            <Col>
              <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Vehículo activo</Text>
              <Text style={{ ...Typography.body, color: Colors.text }}>{vehicle.brand} {vehicle.model} · {vehicle.plate}</Text>
            </Col>
            <TouchableOpacity onPress={() => router.push('/vehiculos')}>
              <Text style={{ ...Typography.caption, color: Colors.accent }}>Cambiar</Text>
            </TouchableOpacity>
          </Card>
        )}

        {vehicleTasks.length === 0 && !showGenerate && (
          <Card style={{ backgroundColor: Colors.warnSoft, borderColor: Colors.warn, marginBottom: Spacing.lg }}>
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Col>
                <Text style={{ ...Typography.body, color: Colors.text }}>No hay mantenimientos configurados</Text>
                <Text style={{ ...Typography.caption, color: Colors.textMuted, marginTop: 2 }}>
                  Genera el plan según marca, modelo y año.
                </Text>
              </Col>
              <PrimaryButton label="Generar plan" onPress={() => setShowGenerate(true)} style={{ minWidth: 140 }} />
            </Row>
          </Card>
        )}

        {showGenerate && (
          <Card style={{ marginBottom: Spacing.lg }}>
            <Text style={{ ...Typography.h3, color: Colors.text, marginBottom: Spacing.md }}>
              Generar plan para {vehicle.brand} {vehicle.model} ({vehicle.year})
            </Text>
            <Text style={{ ...Typography.caption, color: Colors.textMuted, marginBottom: Spacing.md }}>
              Busca intervalos oficiales online y crea las tareas automáticamente.
            </Text>
            <Row style={{ gap: Spacing.md }}>
              <PrimaryButton label={generating ? 'Buscando...' : 'Generar ahora'} onPress={handleGenerateRules} disabled={generating} style={{ flex: 1 }} />
              <SecondaryButton label="Cancelar" onPress={() => setShowGenerate(false)} style={{ flex: 1 }} />
            </Row>
          </Card>
        )}

        {grouped.overdue.length > 0 && (
          <Section title={`Vencidos (${grouped.overdue.length})`}>
            {grouped.overdue.map(task => (
              <Card key={task.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md, marginBottom: Spacing.sm }}>
                <Col>
                  <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
                    <GearIcon size={18} />
                    <Text style={{ ...Typography.body, color: Colors.text }}>{task.name}</Text>
                  </Row>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted, marginTop: 2 }}>
                    Vencido hace {formatKm(Math.abs(task.nextKm - vehicle.currentKm))} km · {formatDate(task.nextDate)}
                  </Text>
                </Col>
                <Row style={{ gap: Spacing.xs }}>
                  <PrimaryButton label="Hecho" onPress={() => handleMarkDone(task)} style={{ minWidth: 80, paddingVertical: Spacing.xs }} />
                  <GhostButton label="Eliminar" onPress={() => handleDelete(task.id)} />
                </Row>
              </Card>
            ))}
          </Section>
        )}

        {grouped.soon.length > 0 && (
          <Section title={`Próximos (${grouped.soon.length})`}>
            {grouped.soon.map(task => (
              <Card key={task.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md, marginBottom: Spacing.sm }}>
                <Col>
                  <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
                    <GearIcon size={18} />
                    <Text style={{ ...Typography.body, color: Colors.text }}>{task.name}</Text>
                  </Row>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted, marginTop: 2 }}>
                    Faltan {formatKm(Math.max(0, task.nextKm - vehicle.currentKm))} km · {formatDate(task.nextDate)}
                  </Text>
                </Col>
                <Row style={{ gap: Spacing.xs }}>
                  <PrimaryButton label="Hecho" onPress={() => handleMarkDone(task)} style={{ minWidth: 80, paddingVertical: Spacing.xs }} />
                  <GhostButton label="Eliminar" onPress={() => handleDelete(task.id)} />
                </Row>
              </Card>
            ))}
          </Section>
        )}

        {grouped.ok.length > 0 && (
          <Section title={`Al día (${grouped.ok.length})`}>
            {grouped.ok.map(task => (
              <Card key={task.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md, marginBottom: Spacing.sm }}>
                <Col>
                  <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
                    <GearIcon size={18} />
                    <Text style={{ ...Typography.body, color: Colors.text }}>{task.name}</Text>
                  </Row>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted, marginTop: 2 }}>
                    Próximo en {formatKm(Math.max(0, task.nextKm - vehicle.currentKm))} km · {formatDate(task.nextDate)}
                  </Text>
                </Col>
                <Row style={{ gap: Spacing.xs }}>
                  <GhostButton label="Editar" onPress={() => router.push(`/mantenimiento?id=${task.id}`)} />
                  <GhostButton label="Eliminar" onPress={() => handleDelete(task.id)} />
                </Row>
              </Card>
            ))}
          </Section>
        )}

        {vehicleTasks.length === 0 && !showGenerate && (
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <GearIcon size={32} />
            <Text style={{ ...Typography.body, color: Colors.textMuted, marginTop: Spacing.sm, textAlign: 'center' }}>
              Genera el plan de mantenimiento para empezar.
            </Text>
          </Card>
        )}
      </Screen>
    </SafeArea>
  );
}