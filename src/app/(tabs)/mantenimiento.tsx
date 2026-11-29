/** Mantenimiento — plan de tareas con estados y fuente online */

import React, { useCallback, useMemo, useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp, useTasks, useHydrated } from '../../context/AppContext';
import { useConfirm } from '../../components/ConfirmDialog';
import { AppTopBar } from '../../components/AppTopBar';
import {
  SafeArea,
  Screen,
  Section,
  Card,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  Pill,
  GearIcon,
  Row,
  Col,
  ProgressBar,
  ConnectionBadge,
  EmptyState,
  GearSpinner,
} from '../../components/UI';
import { VehicleSwitcher } from '../../components/VehicleSwitcher';
import { Colors, Spacing, Typography } from '../../theme/colors';
import { formatKm, formatDate } from '../../utils/helpers';

export default function MantenimientoScreen() {
  const router = useRouter();
  const { state, dispatch, connectivity, selectedVehicle, generatePlan, refreshOnline, showToast } = useApp();
  const { confirm, confirmDialog } = useConfirm();
  const tasks = useTasks();
  const hydrated = useHydrated();
  const [refreshing, setRefreshing] = useState(false);

  const vehicle = selectedVehicle;
  // Solo el plan pendiente: las tareas ya hechas viven en el Historial.
  const vehicleTasks = useMemo(
    () => (vehicle ? tasks.filter(t => t.vehicleId === vehicle.id && !t.completed) : []),
    [tasks, vehicle]
  );
  const completedCount = useMemo(
    () => (vehicle ? tasks.filter(t => t.vehicleId === vehicle.id && t.completed).length : 0),
    [tasks, vehicle]
  );

  const handleGenerate = useCallback(
    async (silent = false) => {
      if (!vehicle) return;
      const res = await generatePlan(vehicle.id);
      Haptics.notificationAsync(
        res.added > 0 ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
      ).catch(() => {});
      if (!silent) {
        showToast(
          res.added > 0
            ? `Plan generado: ${res.added} tareas (${res.online ? 'datos online' : 'catálogo local'})`
            : 'Tu plan ya está completo',
          res.added > 0 ? 'ok' : 'info'
        );
      }
    },
    [generatePlan, vehicle, showToast]
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (connectivity.isInternetReachable) {
        await refreshOnline(vehicle?.id, true);
      }
      if (vehicle && vehicleTasks.length === 0) {
        await handleGenerate(true);
      }
    } finally {
      setRefreshing(false);
    }
  }, [connectivity.isInternetReachable, refreshOnline, handleGenerate, vehicle, vehicleTasks.length]);

  const handleMarkDone = (taskId: string) => {
    if (!vehicle) return;
    const task = vehicleTasks.find(t => t.id === taskId);
    if (!task) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    dispatch({
      type: 'MARK_TASK_DONE',
      payload: { taskId, km: vehicle.currentKm, date: Date.now() },
    });
    showToast(`${task.name} movido al historial`, 'ok');
  };

  const handleDelete = async (id: string) => {
    const task = vehicleTasks.find(t => t.id === id);
    const ok = await confirm({
      title: 'Eliminar tarea',
      message: task ? `¿Eliminar "${task.name}" del plan?` : '¿Eliminar esta tarea de mantenimiento?',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    dispatch({ type: 'DELETE_TASK', payload: id });
    showToast('Tarea eliminada', 'ok');
  };

  const grouped = useMemo(
    () => ({
      overdue: vehicleTasks.filter(t => t.status === 'overdue'),
      soon: vehicleTasks.filter(t => t.status === 'soon'),
      ok: vehicleTasks.filter(t => t.status === 'ok'),
    }),
    [vehicleTasks]
  );

  if (!hydrated) {
    return (
      <SafeArea>
        <AppTopBar title="Mantenimiento" />
        <Screen>
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <GearSpinner size={40} />
          </Card>
        </Screen>
      </SafeArea>
    );
  }

  if (!vehicle) {
    return (
      <SafeArea>
        <AppTopBar title="Mantenimiento" />
        <Screen>
          <EmptyState
            title="Sin vehículo"
            message="Agrega un vehículo en la pestaña Vehículos para generar su plan de mantenimiento."
            action={<PrimaryButton label="Ir a Vehículos" onPress={() => router.push('/vehiculos')} />}
          />
        </Screen>
      </SafeArea>
    );
  }

  const renderTask = (task: (typeof vehicleTasks)[number]) => {
    const kmLeft = task.nextKm - vehicle.currentKm;
    const progress = Math.min(
      1,
      Math.max(0, 1 - kmLeft / Math.max(1, task.intervalKm))
    );
    // Al marcar "Hecho" la tarea sale de esta lista y pasa al Historial;
    // la confirmación la da el aviso en pantalla (toast).
    return (
      <Card key={task.id} style={{ marginBottom: Spacing.sm, padding: Spacing.md }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Col style={{ flex: 1 }}>
            <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
              <GearIcon size={18} />
              <Text style={[Typography.bodyBold, { color: Colors.text, flex: 1 }]}>{task.name}</Text>
            </Row>
            <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: 3 }]}>
              {task.status === 'overdue'
                ? `VENCIDO HACE ${formatKm(Math.abs(kmLeft))}`
                : `FALTAN ${formatKm(Math.max(0, kmLeft))}`}{' '}
              · {formatDate(task.nextDate)}
            </Text>
            <Text style={[Typography.caption, { color: Colors.textDim, marginTop: 1 }]}>
              Intervalo: {formatKm(task.intervalKm)} / {task.intervalMonths} meses
              {task.autoInterval ? ' · AUTO' : ''}
            </Text>
          </Col>
          <Pill variant={task.status}>
            {task.status === 'overdue' ? 'VENCIDO' : task.status === 'soon' ? 'PRONTO' : 'OK'}
          </Pill>
        </Row>
        <ProgressBar
          progress={progress}
          color={task.status === 'overdue' ? Colors.danger : task.status === 'soon' ? Colors.warn : Colors.ok}
          height={4}
          style={{ marginTop: Spacing.sm }}
        />
        <Row style={{ gap: Spacing.sm, marginTop: Spacing.sm }}>
          <PrimaryButton
            label="Hecho"
            icon="✓"
            onPress={() => handleMarkDone(task.id)}
            style={{
              flex: 1,
              minHeight: 40,
              paddingVertical: Spacing.sm,
            }}
          />
          <GhostButton label="Editar" onPress={() => router.push('/tarea?taskId=' + task.id)} />
          <GhostButton label="Eliminar" onPress={() => handleDelete(task.id)} />
        </Row>
      </Card>
    );
  };

  return (
    <SafeArea>
      <AppTopBar
        title="Mantenimiento"
        subtitle={vehicle.brand + ' ' + vehicle.model}
        action={
          <Row style={{ gap: Spacing.sm }}>
            <ConnectionBadge online={connectivity.isInternetReachable} label={connectivity.label} />
            <GhostButton label="⟳" onPress={() => handleGenerate()} />
          </Row>
        }
      />
      <Screen refreshing={refreshing} onRefresh={handleRefresh}>
        <VehicleSwitcher />

        {/* ─── Origen de los intervalos ────────────────────────────────── */}
        {/* ─── Generar plan ────────────────────────────────────────────── */}
        {vehicleTasks.length === 0 ? (
          completedCount > 0 ? (
            <EmptyState
              title="Todo al día"
              message={`Completaste ${completedCount} servicio${completedCount === 1 ? '' : 's'}. No hay mantenimientos pendientes por ahora: cada tarea volverá a aparecer cuando se acerque su próximo ciclo.`}
              icon="✓"
              action={
                <PrimaryButton
                  label="Ver historial"
                  icon="◔"
                  onPress={() => router.push('/historial')}
                />
              }
            />
          ) : (
            <EmptyState
              title="Sin plan de mantenimiento"
              message={`Torko busca los intervalos de ${vehicle.brand} ${vehicle.model} ${vehicle.year} y crea las tareas automáticamente.`}
              action={
                <PrimaryButton
                  label={state.syncing ? 'Buscando...' : 'Generar plan automático'}
                  icon="⚙"
                  loading={state.syncing}
                  onPress={() => handleGenerate()}
                />
              }
            />
          )
        ) : (
          <Card style={{ marginBottom: Spacing.lg }}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Col>
                <Text style={[Typography.h4, { color: Colors.text }]}>
                  {vehicleTasks.length} tareas activas
                </Text>
                <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: 1 }]}>
                  {grouped.overdue.length} VENCIDAS · {grouped.soon.length} PRÓXIMAS · {grouped.ok.length} AL DÍA
                </Text>
              </Col>
              <SecondaryButton
                label="Actualizar"
                icon="⟳"
                loading={state.syncing}
                onPress={() => handleGenerate()}
                style={{ minHeight: 42, paddingVertical: Spacing.sm }}
              />
            </Row>
          </Card>
        )}

        {grouped.overdue.length > 0 && (
          <Section title={`Vencidos (${grouped.overdue.length})`}>{grouped.overdue.map(renderTask)}</Section>
        )}
        {grouped.soon.length > 0 && (
          <Section title={`Próximos (${grouped.soon.length})`}>{grouped.soon.map(renderTask)}</Section>
        )}
        {grouped.ok.length > 0 && (
          <Section title={`Al día (${grouped.ok.length})`}>{grouped.ok.map(renderTask)}</Section>
        )}

        {completedCount > 0 && vehicleTasks.length > 0 && (
          <Card
            style={{
              marginBottom: Spacing.lg,
              backgroundColor: Colors.surface2,
              borderColor: Colors.line,
            }}
          >
            <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Col style={{ flex: 1 }}>
                <Text style={[Typography.bodyBold, { color: Colors.text }]}>
                  ✓ {completedCount} servicio{completedCount === 1 ? '' : 's'} completado
                  {completedCount === 1 ? '' : 's'}
                </Text>
                <Text style={[Typography.caption, { color: Colors.textDim, marginTop: 1 }]}>
                  Guardados en tu historial
                </Text>
              </Col>
              <SecondaryButton label="Ver" icon="◔" onPress={() => router.push('/historial')} />
            </Row>
          </Card>
        )}

        <Section title="Acciones">
          <Row style={{ gap: Spacing.md, flexWrap: 'wrap' }}>
            <PrimaryButton
              label="Nueva tarea"
              icon="＋"
              onPress={() => router.push('/tarea')}
              style={{ flex: 1, minWidth: 160 }}
            />
            <SecondaryButton
              label="Ir a repuestos"
              icon="◷"
              onPress={() => router.push('/repuestos')}
              style={{ flex: 1, minWidth: 160 }}
            />
          </Row>
        </Section>
      </Screen>
      {confirmDialog}
    </SafeArea>
  );
}
