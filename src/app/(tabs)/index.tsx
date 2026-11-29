/** Resumen / Inicio — panel de control del vehículo */

import React, { useCallback, useMemo, useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  useApp,
  useTasks,
  useParts,
  useVehicleHealth,
  useHydrated,
} from '../../context/AppContext';
import { isTrackingVehicle } from '../../services/locationTracking';
import {
  SafeArea,
  Screen,
  Section,
  Card,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  ProgressBar,
  Pill,
  GearIcon,
  VehicleBadge,
  Row,
  Col,
  Divider,
  StatTile,
  ConnectionBadge,
  EmptyState,
  GearSpinner,
} from '../../components/UI';
import { VehicleSwitcher } from '../../components/VehicleSwitcher';
import { AppTopBar } from '../../components/AppTopBar';
import { Colors, Spacing, Typography } from '../../theme/colors';
import { formatKm, formatDate } from '../../utils/helpers';

export default function ResumenScreen() {
  const router = useRouter();
  const { state, dispatch, connectivity, selectedVehicle, refreshOnline, generatePlan, showToast } = useApp();
  const tasks = useTasks();
  const parts = useParts();
  const health = useVehicleHealth();
  const hydrated = useHydrated();
  const [refreshing, setRefreshing] = useState(false);

  const vehicle = selectedVehicle;
  const gpsActive = isTrackingVehicle(vehicle?.id);

  const vehicleTasks = useMemo(
    () => (vehicle ? tasks.filter(t => t.vehicleId === vehicle.id && !t.completed) : []),
    [tasks, vehicle]
  );
  const vehicleParts = useMemo(
    () => (vehicle ? parts.filter(p => p.vehicleId === vehicle.id) : []),
    [parts, vehicle]
  );

  /** El próximo evento: el más cercano entre tareas y repuestos. */
  const nextEvent = useMemo(() => {
    if (!vehicle) return null;
    const candidates = [
      ...vehicleTasks.map(t => ({
        kind: 'task' as const,
        id: t.id,
        name: t.name,
        status: t.status,
        nextKm: t.nextKm,
        nextDate: t.nextDate,
        intervalKm: t.intervalKm,
      })),
      ...vehicleParts.map(p => ({
        kind: 'part' as const,
        id: p.id,
        name: p.commercialName,
        status: p.status,
        nextKm: p.nextKm,
        nextDate: p.nextDate,
        intervalKm: p.intervalKm,
      })),
    ].filter(c => c.status !== 'ok' || c.nextKm - vehicle.currentKm < c.intervalKm);

    if (!candidates.length) return null;
    return candidates.sort((a, b) => a.nextKm - b.nextKm)[0];
  }, [vehicleTasks, vehicleParts, vehicle]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (connectivity.isInternetReachable) {
        await refreshOnline(vehicle?.id, true);
      }
      if (vehicle && vehicleTasks.length === 0) {
        await generatePlan(vehicle.id);
      }
    } finally {
      setRefreshing(false);
    }
  }, [connectivity.isInternetReachable, refreshOnline, generatePlan, vehicle, vehicleTasks.length]);

  const handleMarkDone = () => {
    if (!nextEvent || !vehicle) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (nextEvent.kind === 'task') {
      dispatch({
        type: 'MARK_TASK_DONE',
        payload: { taskId: nextEvent.id, km: vehicle.currentKm, date: Date.now() },
      });
      showToast(`${nextEvent.name} marcado como hecho`, 'ok');
    } else {
      dispatch({
        type: 'UPSERT_PART',
        payload: {
          ...vehicleParts.find(p => p.id === nextEvent.id)!,
          installKm: vehicle.currentKm,
          installDate: Date.now(),
          nextKm: vehicle.currentKm + nextEvent.intervalKm,
          nextDate: Date.now() + 180 * 24 * 60 * 60 * 1000,
          status: 'ok',
          updatedAt: Date.now(),
        },
      });
      showToast(`${nextEvent.name} registrado como repuesto nuevo`, 'ok');
    }
  };

  if (!hydrated) {
    return (
      <SafeArea>
        <AppTopBar />
        <Screen>
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <GearSpinner size={40} />
            <Text style={[Typography.body, { color: Colors.textMuted, marginTop: Spacing.md }]}>
              Cargando tus datos...
            </Text>
          </Card>
        </Screen>
      </SafeArea>
    );
  }

  if (!vehicle) {
    return (
      <SafeArea>
        <AppTopBar
          action={<GearIcon onPress={() => router.push('/ajustes')} size={24} />}
        />
        <Screen>
          <EmptyState
            title="Sin vehículos"
            message="Agrega tu primer vehículo para empezar a gestionar su mantenimiento."
            action={
              <PrimaryButton
                label="Agregar vehículo"
                onPress={() => router.push('/vehiculo')}
                icon="＋"
              />
            }
          />
        </Screen>
      </SafeArea>
    );
  }

  const progress = nextEvent
    ? Math.min(1, Math.max(0, 1 - (nextEvent.nextKm - vehicle.currentKm) / nextEvent.intervalKm))
    : 0;

  const healthColor =
    health.score >= 85 ? Colors.ok : health.score >= 55 ? Colors.warn : Colors.danger;

  return (
    <SafeArea>
      <AppTopBar
        action={
          <Row style={{ gap: Spacing.sm }}>
            <ConnectionBadge online={connectivity.isInternetReachable} label={connectivity.label} />
            <GhostButton label="Ajustes" onPress={() => router.push('/ajustes')} />
          </Row>
        }
      />
      <Screen refreshing={refreshing} onRefresh={handleRefresh}>
        <VehicleSwitcher />

        {/* ─── Tarjeta del vehículo ─────────────────────────────────────── */}
        <Card style={{ marginBottom: Spacing.lg }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Row style={{ gap: Spacing.md, flex: 1 }}>
              <VehicleBadge initials={(vehicle.brand[0] || '') + (vehicle.model[0] || '')} />
              <Col>
                <Text style={[Typography.h3, { color: Colors.text }]}>
                  {vehicle.brand} {vehicle.model}
                </Text>
                <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: 2 }]}>
                  {vehicle.year} · {vehicle.plate}
                </Text>
                {vehicle.vin ? (
                  <Text style={[Typography.caption, { color: Colors.textDim, marginTop: 1 }]}>
                    VIN ...{vehicle.vin.slice(-6)}
                  </Text>
                ) : null}
              </Col>
            </Row>
            <Col style={{ alignItems: 'flex-end' }}>
              <Text style={[Typography.metric, { color: Colors.accent }]}>
                {formatKm(vehicle.currentKm)}
              </Text>
              <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>KM ACTUALES</Text>
              {gpsActive && (
                <Pill variant="ok" style={{ marginTop: 4 }}>
                  GPS ACTIVO
                </Pill>
              )}
            </Col>
          </Row>
        </Card>

        {/* ─── Salud del vehículo ──────────────────────────────────────── */}
        <Card style={{ marginBottom: Spacing.lg }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[Typography.h4, { color: Colors.text }]}>Salud del vehículo</Text>
            <Text style={[Typography.h3, { color: healthColor }]}>{health.score}%</Text>
          </Row>
          <ProgressBar progress={health.score / 100} color={healthColor} height={8} style={{ marginTop: Spacing.sm }} />
          <Text style={[Typography.captionBold, { color: healthColor, marginTop: Spacing.xs }]}>
            {health.label.toUpperCase()}
          </Text>
          <Divider />
          <Row style={{ gap: Spacing.sm }}>
            <StatTile label="Vencidos" value={String(health.overdue)} color={health.overdue ? Colors.danger : Colors.text} icon="⚠" />
            <StatTile label="Próximos" value={String(health.soon)} color={health.soon ? Colors.warn : Colors.text} icon="⏱" />
            <StatTile label="Al día" value={String(health.ok)} color={Colors.ok} icon="✓" />
          </Row>
        </Card>

        {/* ─── Próximo servicio ────────────────────────────────────────── */}
        <Section title="Próximo servicio">
          {nextEvent ? (
            <Card>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Col>
                  <Text style={[Typography.h3, { color: Colors.text }]}>{nextEvent.name}</Text>
                  <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: 2 }]}>
                    CADA {formatKm(nextEvent.intervalKm)} · {nextEvent.kind === 'part' ? 'REPUESTO' : 'MANTENIMIENTO'}
                  </Text>
                </Col>
                <Pill variant={nextEvent.status}>
                  {nextEvent.status === 'overdue' ? 'VENCIDO' : nextEvent.status === 'soon' ? 'PRONTO' : 'OK'}
                </Pill>
              </Row>
              <Divider />
              <Row style={{ justifyContent: 'space-between', marginTop: Spacing.sm }}>
                <Col>
                  <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>FALTAN</Text>
                  <Text style={[Typography.h2, { color: Colors.accent }]}>
                    {formatKm(Math.max(0, nextEvent.nextKm - vehicle.currentKm))}
                  </Text>
                </Col>
                <Col style={{ alignItems: 'flex-end' }}>
                  <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>FECHA</Text>
                  <Text style={[Typography.bodyBold, { color: Colors.text }]}>
                    {formatDate(nextEvent.nextDate)}
                  </Text>
                </Col>
              </Row>
              <ProgressBar
                progress={progress}
                color={nextEvent.status === 'overdue' ? Colors.danger : Colors.accent}
                style={{ marginTop: Spacing.md }}
              />
              <PrimaryButton
                label="Marcar como hecho"
                icon="✓"
                onPress={handleMarkDone}
                style={{ marginTop: Spacing.md }}
              />
            </Card>
          ) : (
            <EmptyState
              title="Todo al día"
              message="No hay mantenimientos próximos. Genera el plan automático desde la pestaña Mantenimiento."
              icon="✓"
              action={
                <PrimaryButton
                  label="Generar plan"
                  icon="⚙"
                  onPress={() => router.push('/mantenimiento')}
                />
              }
            />
          )}
        </Section>

        {/* ─── Próximos mantenimientos ─────────────────────────────────── */}
        {vehicleTasks.filter(t => t.status !== 'ok').length > 1 && (
          <Section
            title="Requieren atención"
            action={<GhostButton label="Ver todos" onPress={() => router.push('/mantenimiento')} />}
          >
            {vehicleTasks
              .filter(t => t.status !== 'ok')
              .slice(0, 4)
              .map(task => (
                <Card
                  key={task.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: Spacing.md,
                    marginBottom: Spacing.sm,
                  }}
                >
                  <Col style={{ flex: 1 }}>
                    <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
                      <GearIcon size={18} />
                      <Text style={[Typography.bodyBold, { color: Colors.text }]}>{task.name}</Text>
                    </Row>
                    <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: 3 }]}>
                      FALTAN {formatKm(Math.max(0, task.nextKm - vehicle.currentKm))} · {formatDate(task.nextDate)}
                    </Text>
                  </Col>
                  <Pill variant={task.status}>{task.status === 'overdue' ? 'VENCIDO' : 'PRONTO'}</Pill>
                </Card>
              ))}
          </Section>
        )}

        {/* ─── Estado de datos online ──────────────────────────────────── */}
        {state.lastSyncMessage && (
          <Card style={{ marginBottom: Spacing.lg, backgroundColor: Colors.surface2 }}>
            <Row style={{ gap: Spacing.sm }}>
              <Text style={{ fontSize: 16 }}>{connectivity.isInternetReachable ? '☁' : '⚠'}</Text>
              <Text style={[Typography.captionBold, { color: Colors.textMuted, flex: 1 }]}>
                {state.lastSyncMessage}
              </Text>
            </Row>
          </Card>
        )}

        {/* ─── Acciones rápidas ────────────────────────────────────────── */}
        <Section title="Acciones rápidas">
          <Row style={{ gap: Spacing.md, flexWrap: 'wrap' }}>
            <PrimaryButton
              label="Registrar mantenimiento"
              icon="🔧"
              onPress={() => router.push('/mantenimiento')}
              style={{ flex: 1, minWidth: 160 }}
            />
            <SecondaryButton
              label="Agregar repuesto"
              icon="＋"
              onPress={() => router.push('/repuesto')}
              style={{ flex: 1, minWidth: 160 }}
            />
          </Row>
          <Row style={{ gap: Spacing.md, flexWrap: 'wrap', marginTop: Spacing.md }}>
            <GhostButton label="Editar vehículo" onPress={() => router.push('/vehiculo')} />
            <GhostButton label="Ver repuestos" onPress={() => router.push('/repuestos')} />
            <GhostButton
              label={state.syncing ? 'Sincronizando...' : 'Actualizar datos'}
              onPress={handleRefresh}
            />
          </Row>
        </Section>
      </Screen>
    </SafeArea>
  );
}
