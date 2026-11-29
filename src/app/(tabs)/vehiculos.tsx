/** Vehículos — lista, alta y edición con datos online */

import React, { useCallback, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useApp, useVehicles, useHydrated } from '../../context/AppContext';
import { VehicleForm } from '../../components/VehicleForm';
import { useConfirm } from '../../components/ConfirmDialog';
import { AppTopBar } from '../../components/AppTopBar';
import {
  SafeArea,
  Screen,
  Card,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  VehicleBadge,
  Row,
  Col,
  Divider,
  ConnectionBadge,
  EmptyState,
  GearSpinner,
  Pill,
} from '../../components/UI';
import { Colors, Spacing, Typography } from '../../theme/colors';
import { formatKm, getInitials } from '../../utils/helpers';
import { Vehicle } from '../../types';

export default function VehiculosScreen() {
  const { state, dispatch, connectivity, refreshOnline, showToast } = useApp();
  const { confirm, confirmDialog } = useConfirm();
  const vehicles = useVehicles();
  const hydrated = useHydrated();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const editingVehicle = editingId ? vehicles.find(v => v.id === editingId) ?? null : null;

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (connectivity.isInternetReachable) {
        for (const v of vehicles) {
          await refreshOnline(v.id, true);
        }
      }
    } finally {
      setRefreshing(false);
    }
  }, [connectivity.isInternetReachable, refreshOnline, vehicles]);

  const handleDelete = async (id: string) => {
    const ok = await confirm({
      title: 'Eliminar vehículo',
      message: '¿Seguro que quieres eliminar este vehículo y todos sus datos?',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    dispatch({ type: 'DELETE_VEHICLE', payload: id });
    showToast('Vehículo eliminado', 'ok');
  };

  const selectVehicle = (v: Vehicle) => {
    dispatch({ type: 'SET_SELECTED_VEHICLE', payload: v.id });
  };

  const countsByVehicle = useMemo(() => {
    const map: Record<string, { tasks: number; parts: number }> = {};
    for (const v of vehicles) {
      map[v.id] = {
        tasks: state.tasks.filter(t => t.vehicleId === v.id && !t.completed).length,
        parts: state.parts.filter(p => p.vehicleId === v.id).length,
      };
    }
    return map;
  }, [vehicles, state.tasks, state.parts]);

  if (!hydrated) {
    return (
      <SafeArea>
        <AppTopBar title="Mis Vehículos" />
        <Screen>
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <GearSpinner size={40} />
          </Card>
        </Screen>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <AppTopBar
        title="Mis Vehículos"
        subtitle={`${vehicles.length} ${vehicles.length === 1 ? 'vehiculo' : 'vehiculos'}`}
        action={
          <Row style={{ gap: Spacing.sm }}>
            <ConnectionBadge online={connectivity.isInternetReachable} label={connectivity.label} />
            <Text
              onPress={() => {
                setEditingId(null);
                setShowForm(true);
              }}
              suppressHighlighting
              style={{ fontSize: 24, color: Colors.accent, fontWeight: '800' }}
            >
              ＋
            </Text>
          </Row>
        }
      />
      <Screen refreshing={refreshing} onRefresh={handleRefresh}>
        {showForm && (
          <View style={{ marginBottom: Spacing.lg }}>
            <VehicleForm
              vehicle={editingVehicle}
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

        {vehicles.length === 0 && !showForm && (
          <EmptyState
            title="Sin vehículos registrados"
            message="Toca + para agregar tu primer vehículo. Puedes escanear el VIN de la tarjeta de propiedad."
            action={
              <PrimaryButton
                label="Agregar vehículo"
                icon="＋"
                onPress={() => {
                  setEditingId(null);
                  setShowForm(true);
                }}
              />
            }
          />
        )}

        {vehicles.map(v => {
          const counts = countsByVehicle[v.id];
          const isActive = state.selectedVehicleId === v.id;
          return (
            <Card
              key={v.id}
              style={{
                marginBottom: Spacing.md,
                borderColor: isActive ? Colors.accent : Colors.line,
                borderWidth: isActive ? 1.5 : 1,
              }}
            >
              <Row style={{ alignItems: 'center', gap: Spacing.md }}>
                <VehicleBadge initials={getInitials(v.brand, v.model)} />
                <Col style={{ flex: 1 }}>
                  <Text style={[Typography.h3, { color: Colors.text }]}>
                    {v.brand} {v.model}
                  </Text>
                  <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: 2 }]}>
                    {v.year} · {v.plate}
                  </Text>
                  <Text style={[Typography.caption, { color: Colors.textDim, marginTop: 1 }]}>
                    {counts.tasks} mantenimientos · {counts.parts} repuestos
                    {v.usage === 'severe' ? ' · uso intenso' : ''}
                  </Text>
                </Col>
                <Col style={{ alignItems: 'flex-end' }}>
                  <Text style={[Typography.h2, { color: Colors.accent }]}>{formatKm(v.currentKm)}</Text>
                  <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>KM</Text>
                </Col>
              </Row>

              {isActive && (
                <Pill variant="accent" style={{ marginTop: Spacing.sm, alignSelf: 'flex-start' }}>
                  ACTIVO
                </Pill>
              )}

              <Divider style={{ marginVertical: Spacing.md }} />
              <Row style={{ gap: Spacing.sm, flexWrap: 'wrap' }}>
                {!isActive && (
                  <SecondaryButton
                    label="Usar"
                    onPress={() => selectVehicle(v)}
                    style={{ flex: 1, minWidth: 90, minHeight: 42, paddingVertical: Spacing.sm }}
                  />
                )}
                <GhostButton
                  label="Editar"
                  onPress={() => {
                    setEditingId(v.id);
                    setShowForm(true);
                  }}
                />
                <GhostButton label="Eliminar" onPress={() => handleDelete(v.id)} />
              </Row>
            </Card>
          );
        })}

        {vehicles.length > 0 && !showForm && (
          <SecondaryButton
            label="Agregar otro vehículo"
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
