/** Repuestos — piezas instaladas con próximo cambio automático */

import React, { useCallback, useMemo, useState } from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp, useParts, useHydrated } from '../../context/AppContext';
import { PartForm } from '../../components/PartForm';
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
import { MAINTENANCE_CATEGORIES_LABELS } from '../../types';

export default function RepuestosScreen() {
  const router = useRouter();
  const { dispatch, connectivity, selectedVehicle, showToast } = useApp();
  const { confirm, confirmDialog } = useConfirm();
  const parts = useParts();
  const hydrated = useHydrated();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const vehicle = selectedVehicle;
  const vehicleParts = useMemo(
    () => (vehicle ? parts.filter(p => p.vehicleId === vehicle.id) : []),
    [parts, vehicle]
  );
  const editingPart = editingId ? vehicleParts.find(p => p.id === editingId) ?? null : null;

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    // Los intervalos de repuestos se recalculan solos al abrir la app
    await new Promise(r => setTimeout(r, 400));
    setRefreshing(false);
  }, []);

  const handleDelete = async (id: string) => {
    const part = vehicleParts.find(p => p.id === id);
    const ok = await confirm({
      title: 'Eliminar repuesto',
      message: part ? `¿Eliminar "${part.commercialName}"?` : '¿Seguro?',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    dispatch({ type: 'DELETE_PART', payload: id });
    showToast('Repuesto eliminado', 'ok');
  };

  const handleMarkReplaced = (id: string) => {
    if (!vehicle) return;
    const part = vehicleParts.find(p => p.id === id);
    if (!part) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    dispatch({
      type: 'UPSERT_PART',
      payload: {
        ...part,
        installKm: vehicle.currentKm,
        installDate: Date.now(),
        nextKm: vehicle.currentKm + part.intervalKm,
        nextDate: Date.now() + part.intervalMonths * 30 * 24 * 60 * 60 * 1000,
        status: 'ok',
        updatedAt: Date.now(),
      },
    });
  };

  const grouped = useMemo(
    () => ({
      overdue: vehicleParts.filter(p => p.status === 'overdue'),
      soon: vehicleParts.filter(p => p.status === 'soon'),
      ok: vehicleParts.filter(p => p.status === 'ok'),
    }),
    [vehicleParts]
  );

  if (!hydrated) {
    return (
      <SafeArea>
        <AppTopBar title="Repuestos" />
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
        <AppTopBar title="Repuestos" />
        <Screen>
          <EmptyState
            title="Sin vehículo"
            message="Selecciona o agrega un vehículo en la pestaña Vehículos para registrar repuestos."
            action={<PrimaryButton label="Ir a Vehículos" onPress={() => router.push('/vehiculos')} />}
          />
        </Screen>
      </SafeArea>
    );
  }

  const renderPart = (part: (typeof vehicleParts)[number]) => {
    const kmLeft = part.nextKm - vehicle.currentKm;
    const progress = Math.min(1, Math.max(0, 1 - kmLeft / Math.max(1, part.intervalKm)));
    return (
      <Card key={part.id} style={{ marginBottom: Spacing.sm, padding: Spacing.md }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Col style={{ flex: 1 }}>
            <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
              <GearIcon size={18} />
              <Text style={[Typography.bodyBold, { color: Colors.text, flex: 1 }]}>
                {part.commercialName}
              </Text>
            </Row>
            {part.category && (
              <Text style={[Typography.caption, { color: Colors.textDim, marginTop: 2 }]}>
                {MAINTENANCE_CATEGORIES_LABELS[part.category]}
                {part.brand ? ` · ${part.brand}` : ''}
              </Text>
            )}
            <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: 3 }]}>
              {part.status === 'overdue'
                ? `VENCIDO HACE ${formatKm(Math.abs(kmLeft))}`
                : `FALTAN ${formatKm(Math.max(0, kmLeft))}`}{' '}
              · {formatDate(part.nextDate)}
            </Text>
            <Text style={[Typography.caption, { color: Colors.textDim, marginTop: 1 }]}>
              Instalado a {formatKm(part.installKm)} km · Vida útil {formatKm(part.intervalKm)} km
              {part.autoInterval ? ' · AUTO' : ''}
            </Text>
          </Col>
          <Pill variant={part.status}>
            {part.status === 'overdue' ? 'VENCIDO' : part.status === 'soon' ? 'PRONTO' : 'OK'}
          </Pill>
        </Row>
        <ProgressBar
          progress={progress}
          color={part.status === 'overdue' ? Colors.danger : part.status === 'soon' ? Colors.warn : Colors.ok}
          height={4}
          style={{ marginTop: Spacing.sm }}
        />
        <Row style={{ gap: Spacing.sm, marginTop: Spacing.sm }}>
          <PrimaryButton
            label="Reemplazado"
            icon="✓"
            onPress={() => handleMarkReplaced(part.id)}
            style={{ flex: 1, minHeight: 40, paddingVertical: Spacing.sm }}
          />
          <GhostButton
            label="Editar"
            onPress={() => {
              setEditingId(part.id);
              setShowForm(true);
            }}
          />
          <GhostButton label="Eliminar" onPress={() => handleDelete(part.id)} />
        </Row>
      </Card>
    );
  };

  return (
    <SafeArea>
      <AppTopBar
        title="Repuestos"
        subtitle={vehicle.brand + ' ' + vehicle.model}
        action={
          <Row style={{ gap: Spacing.sm }}>
            <ConnectionBadge online={connectivity.isInternetReachable} label={connectivity.label} />
            <GhostButton
              label="＋"
              onPress={() => {
                setEditingId(null);
                setShowForm(true);
              }}
            />
          </Row>
        }
      />
      <Screen refreshing={refreshing} onRefresh={handleRefresh}>
        <VehicleSwitcher />

        {showForm && (
          <View style={{ marginBottom: Spacing.lg }}>
            <PartForm
              vehicle={vehicle}
              part={editingPart}
              onSaved={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              onCancel={() => {
                setShowForm(false);
                setEditingId(null);
              }}
            />
          </View>
        )}

        {vehicleParts.length === 0 && !showForm && (
          <EmptyState
            title="Sin repuestos registrados"
            message="Registra las piezas que ya cambiaste. Torko calcula solo el kilometraje del próximo cambio."
            action={
              <PrimaryButton
                label="Registrar repuesto"
                icon="＋"
                onPress={() => {
                  setEditingId(null);
                  setShowForm(true);
                }}
              />
            }
          />
        )}

        {grouped.overdue.length > 0 && (
          <Section title={`Por reemplazar (${grouped.overdue.length})`}>{grouped.overdue.map(renderPart)}</Section>
        )}
        {grouped.soon.length > 0 && (
          <Section title={`Próximos (${grouped.soon.length})`}>{grouped.soon.map(renderPart)}</Section>
        )}
        {grouped.ok.length > 0 && (
          <Section title={`Al día (${grouped.ok.length})`}>{grouped.ok.map(renderPart)}</Section>
        )}

        {vehicleParts.length > 0 && !showForm && (
          <SecondaryButton
            label="Agregar otro repuesto"
            icon="＋"
            onPress={() => {
              setEditingId(null);
              setShowForm(true);
            }}
          />
        )}
      </Screen>
      {confirmDialog}
    </SafeArea>
  );
}
