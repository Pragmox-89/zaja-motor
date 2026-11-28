/** Historial — mantenimientos hechos y repuestos registrados */

import React, { useMemo, useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp, useHydrated } from '../../context/AppContext';
import {
  SafeArea,
  Screen,
  Card,
  Pill,
  TopBar,
  Row,
  Col,
  EmptyState,
  ChipSelect,
  GearSpinner,
} from '../../components/UI';
import { Colors, Spacing, Typography } from '../../theme/colors';
import { formatKm, formatDate } from '../../utils/helpers';
import { MAINTENANCE_CATEGORIES_LABELS } from '../../types';

type Filter = 'todo' | 'mantenimientos' | 'repuestos';

const FILTER_OPTIONS: { value: Filter; label: string }[] = [
  { value: 'todo', label: 'Todo' },
  { value: 'mantenimientos', label: 'Mantenimientos' },
  { value: 'repuestos', label: 'Repuestos' },
];

export default function HistorialScreen() {
  const router = useRouter();
  const { state, selectedVehicle, connectivity } = useApp();
  const hydrated = useHydrated();
  const [filter, setFilter] = useState<Filter>('todo');

  const rows = useMemo(() => {
    if (!selectedVehicle) return [];
    const tasks = state.tasks
      .filter(t => t.vehicleId === selectedVehicle.id)
      .map(t => ({
        kind: 'mantenimiento' as const,
        id: t.id,
        title: t.name,
        subtitle: t.category ? MAINTENANCE_CATEGORIES_LABELS[t.category] : undefined,
        date: t.lastDate,
        km: t.lastKm,
        nextKm: t.nextKm,
        intervalKm: t.intervalKm,
        price: undefined as number | undefined,
      }));
    const parts = state.parts
      .filter(p => p.vehicleId === selectedVehicle.id)
      .map(p => ({
        kind: 'repuesto' as const,
        id: p.id,
        title: p.commercialName,
        subtitle: p.matchedLabel ?? (p.category ? MAINTENANCE_CATEGORIES_LABELS[p.category] : undefined),
        date: p.installDate,
        km: p.installKm,
        nextKm: p.nextKm,
        intervalKm: p.intervalKm,
        price: p.price,
      }));
    const all = [...tasks, ...parts].sort((a, b) => b.date - a.date);
    if (filter === 'mantenimientos') return all.filter(r => r.kind === 'mantenimiento');
    if (filter === 'repuestos') return all.filter(r => r.kind === 'repuesto');
    return all;
  }, [state.tasks, state.parts, selectedVehicle, filter]);

  if (!hydrated) {
    return (
      <SafeArea>
        <TopBar title="Historial" />
        <Screen>
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <GearSpinner size={40} />
          </Card>
        </Screen>
      </SafeArea>
    );
  }

  if (!selectedVehicle) {
    return (
      <SafeArea>
        <TopBar title="Historial" />
        <Screen>
          <EmptyState
            title="Sin vehículo"
            message="Agrega un vehículo en la pestaña Vehículos para ver su historial."
            action={<Text style={{ color: Colors.accent, fontWeight: '700' }} onPress={() => router.push('/vehiculo')}>Ir a Vehículos</Text>}
          />
        </Screen>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <TopBar title="Historial" subtitle={selectedVehicle.brand + ' ' + selectedVehicle.model} />
      <Screen>
        <ChipSelect
          label="FILTRAR"
          options={FILTER_OPTIONS}
          value={filter}
          onChange={v => setFilter(v)}
        />

        {rows.length === 0 ? (
          <EmptyState
            title="Sin registros"
            message="Cuando marques mantenimientos como hechos o registres repuestos, aparecerán aquí."
            icon="◔"
          />
        ) : (
          rows.map(r => (
            <Card key={r.kind + r.id} style={{ marginBottom: Spacing.sm, padding: Spacing.md }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Col style={{ flex: 1 }}>
                  <Text style={[Typography.bodyBold, { color: Colors.text }]}>
                    {r.kind === 'repuesto' ? '⚙ ' : '🔧 '}
                    {r.title}
                  </Text>
                  {r.subtitle ? (
                    <Text style={[Typography.caption, { color: Colors.textDim, marginTop: 2 }]}>
                      {r.subtitle}
                    </Text>
                  ) : null}
                  <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: 4 }]}>
                    {formatDate(r.date)} · A {formatKm(r.km)} KM
                  </Text>
                  <Text style={[Typography.caption, { color: Colors.textDim, marginTop: 1 }]}>
                    Próximo: {formatKm(r.nextKm)} km · cada {formatKm(r.intervalKm)}
                    {r.price != null ? ` · S/${r.price}` : ''}
                  </Text>
                </Col>
                <Pill variant={r.kind === 'repuesto' ? 'accent' : 'ok'}>
                  {r.kind === 'repuesto' ? 'REPUESTO' : 'HECHO'}
                </Pill>
              </Row>
            </Card>
          ))
        )}

        <Text style={[Typography.caption, { color: Colors.textDim, textAlign: 'center', marginTop: Spacing.lg }]}>
          {connectivity.label} · {rows.length} registro{rows.length === 1 ? '' : 's'}
        </Text>
      </Screen>
    </SafeArea>
  );
}
