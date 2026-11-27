/** Resumen / Inicio */

import React, { useEffect } from 'react';
import { Alert, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp, useVehicles, useTasks, useParts } from '../../context/AppContext';
import { useMaintenanceLookup } from '../../services/maintenanceLookup';
import { useKmTracking } from '../../services/locationTracking';
import { SafeArea, Screen, Section, Card, PrimaryButton, SecondaryButton, GhostButton, ProgressBar, Pill, GearIcon, VehicleBadge, TopBar, Row, Col, Divider } from '../../components/UI';
import { Colors, Spacing, Typography } from '../../theme/colors';
import { formatKm, formatDate, getTaskStatus, getPartStatus } from '../../utils/helpers';

export default function ResumenScreen() {
  const router = useRouter();
  const { state, dispatch } = useApp();
  const vehicles = useVehicles();
  const tasks = useTasks();
  const parts = useParts();
  const settings = state.settings;
  const { fetchRules } = useMaintenanceLookup();
  const { start, stop, isTracking } = useKmTracking(vehicles[0]?.id || null);

  const activeVehicle = vehicles[0];

  useEffect(() => {
    if (activeVehicle) {
      fetchRules(activeVehicle.brand, activeVehicle.model, activeVehicle.year, activeVehicle.vin);
      if (settings.useGpsTracking) start();
    }
    return () => stop();
  }, [activeVehicle?.id]);

  useEffect(() => {
    if (!activeVehicle) return;
    const now = Date.now();
    const currentKm = activeVehicle.currentKm;

    tasks.forEach(t => {
      if (t.vehicleId !== activeVehicle.id) return;
      const nextKm = t.lastKm + t.intervalKm;
      const nextDate = t.lastDate + t.intervalMonths * 30 * 24 * 60 * 60 * 1000;
      const kmLeft = nextKm - currentKm;
      const daysLeft = Math.ceil((nextDate - now) / (24 * 60 * 60 * 1000));
      let status: 'ok' | 'soon' | 'overdue' = 'ok';
      if (kmLeft <= 0 || daysLeft <= 0) status = 'overdue';
      else if (kmLeft <= settings.notifySoonKm || daysLeft <= settings.notifySoonDays) status = 'soon';
      if (status !== t.status || nextKm !== t.nextKm || nextDate !== t.nextDate) {
        dispatch({ type: 'UPSERT_TASK', payload: { ...t, nextKm, nextDate, status, updatedAt: Date.now() } });
      }
    });

    parts.forEach(p => {
      if (p.vehicleId !== activeVehicle.id) return;
      const nextKm = p.installKm + p.intervalKm;
      const nextDate = p.installDate + p.intervalMonths * 30 * 24 * 60 * 60 * 1000;
      const kmLeft = nextKm - currentKm;
      const daysLeft = Math.ceil((nextDate - now) / (24 * 60 * 60 * 1000));
      let status: 'ok' | 'soon' | 'overdue' = 'ok';
      if (kmLeft <= 0 || daysLeft <= 0) status = 'overdue';
      else if (kmLeft <= settings.notifySoonKm || daysLeft <= settings.notifySoonDays) status = 'soon';
      if (status !== p.status || nextKm !== p.nextKm || nextDate !== p.nextDate) {
        dispatch({ type: 'UPSERT_PART', payload: { ...p, nextKm, nextDate, status, updatedAt: Date.now() } });
      }
    });
  }, [activeVehicle?.currentKm, activeVehicle?.id]);

  const vehicleTasks = activeVehicle ? tasks.filter(t => t.vehicleId === activeVehicle.id) : [];
  const soonTasks = vehicleTasks.filter(t => t.status === 'soon' || t.status === 'overdue');
  const nextTask = soonTasks.sort((a, b) => (a.nextKm - activeVehicle.currentKm) - (b.nextKm - activeVehicle.currentKm))[0];

  if (!activeVehicle) {
    return (
      <SafeArea>
        <Screen>
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <GearIcon size={48} />
            <Text style={{ ...Typography.h2, color: Colors.text, marginTop: Spacing.md }}>Sin vehículos</Text>
            <Text style={{ ...Typography.body, color: Colors.textMuted, marginTop: Spacing.xs, textAlign: 'center' }}>
              Agrega tu primer vehículo para empezar a gestionar su mantenimiento.
            </Text>
            <PrimaryButton label="Agregar vehículo" onPress={() => router.push('/vehiculo')} style={{ marginTop: Spacing.lg, width: '100%' }} />
          </Card>
        </Screen>
      </SafeArea>
    );
  }

  const progress = nextTask ? Math.min(1, Math.max(0, 1 - (nextTask.nextKm - activeVehicle.currentKm) / nextTask.intervalKm)) : 0;

  return (
    <SafeArea>
      <TopBar title="Zaja Motor" action={<GearIcon onPress={() => router.push('/ajustes')} size={24} />} />
      <Screen>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
          <VehicleBadge initials={activeVehicle.brand[0] + activeVehicle.model[0]} />
          <View style={{ flex: 1 }}>
            <Text style={{ ...Typography.h3, color: Colors.text }}>{activeVehicle.brand} {activeVehicle.model}</Text>
            <Text style={{ ...Typography.caption, color: Colors.textMuted }}>
              {activeVehicle.year} · {activeVehicle.plate} {activeVehicle.vin ? `· VIN: ${activeVehicle.vin.slice(-6)}` : ''}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ ...Typography.h2, color: Colors.text, fontWeight: '600' }}>{formatKm(activeVehicle.currentKm)}</Text>
            <Text style={{ ...Typography.caption, color: Colors.textMuted }}>km actuales</Text>
            {isTracking && <Text style={{ ...Typography.eyebrow, color: Colors.accent, marginTop: 2 }}>GPS activo</Text>}
          </View>
        </Card>

        <Section title="Próximo servicio">
          {nextTask ? (
            <Card>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Col>
                  <Text style={{ ...Typography.h3, color: Colors.text }}>{nextTask.name}</Text>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted, marginTop: 2 }}>
                    Cada {formatKm(nextTask.intervalKm)} · {nextTask.intervalMonths} meses
                  </Text>
                </Col>
                <Pill variant={nextTask.status}>{nextTask.status === 'overdue' ? 'VENCIDO' : nextTask.status === 'soon' ? 'PRONTO' : 'OK'}</Pill>
              </Row>
              <Divider />
              <Row style={{ justifyContent: 'space-between', marginTop: Spacing.sm }}>
                <Col>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Faltan</Text>
                  <Text style={{ ...Typography.h2, color: Colors.accent, fontWeight: '600' }}>
                    {formatKm(Math.max(0, nextTask.nextKm - activeVehicle.currentKm))}
                  </Text>
                </Col>
                <Col style={{ alignItems: 'flex-end' }}>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Último</Text>
                  <Text style={{ ...Typography.body, color: Colors.text }}>{formatKm(nextTask.lastKm)} km · {formatDate(nextTask.lastDate)}</Text>
                </Col>
              </Row>
              <ProgressBar progress={progress} style={{ marginTop: Spacing.md }} />
              <PrimaryButton
                label="Marcar como hecho"
                onPress={() => {
                  dispatch({ type: 'MARK_TASK_DONE', payload: { taskId: nextTask.id, km: activeVehicle.currentKm, date: Date.now() } });
                }}
                style={{ marginTop: Spacing.md }}
              />
            </Card>
          ) : (
            <Card style={{ alignItems: 'center', padding: 30 }}>
              <GearIcon size={32} />
              <Text style={{ ...Typography.body, color: Colors.textMuted, marginTop: Spacing.sm, textAlign: 'center' }}>
                No hay mantenimientos configurados. Ve a la pestaña Mantenimiento.
              </Text>
            </Card>
          )}
        </Section>

        {soonTasks.length > 1 && (
          <Section title="Próximos mantenimientos" action={<GhostButton label="Ver todos" onPress={() => router.push('/mantenimiento')} />}>
            {soonTasks.slice(1, 4).map(task => (
              <Card key={task.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md, marginBottom: Spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
                    <GearIcon size={18} />
                    <Text style={{ ...Typography.body, color: Colors.text }}>{task.name}</Text>
                  </Row>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted, marginTop: 2 }}>
                    Faltan {formatKm(Math.max(0, task.nextKm - activeVehicle.currentKm))} · {formatDate(task.nextDate)}
                  </Text>
                </View>
                <Pill variant={task.status}>{task.status === 'overdue' ? 'VENCIDO' : 'PRONTO'}</Pill>
              </Card>
            ))}
          </Section>
        )}

        <Section title="Acciones rápidas">
          <Row style={{ gap: Spacing.md, flexWrap: 'wrap' }}>
            <PrimaryButton label="Registrar mantenimiento" onPress={() => router.push('/mantenimiento')} style={{ flex: 1, minWidth: 160 }} />
            <SecondaryButton label="Agregar repuesto" onPress={() => router.push('/repuesto')} style={{ flex: 1, minWidth: 160 }} />
          </Row>
          <Row style={{ gap: Spacing.md, flexWrap: 'wrap', marginTop: Spacing.md }}>
            <GhostButton label="Editar vehículo" onPress={() => router.push('/vehiculo')} />
            <GhostButton label="Ver repuestos" onPress={() => router.push('/repuestos')} />
          </Row>
        </Section>
      </Screen>
    </SafeArea>
  );
}