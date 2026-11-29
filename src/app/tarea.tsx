/** Formulario de Tarea de Mantenimiento (crear/editar) — intervalos automáticos */

import React, { useEffect, useMemo, useState } from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp, useVehicles } from '../context/AppContext';
import { defaultIntervalFor } from '../services/partsCatalog';
import { useConfirm } from '../components/ConfirmDialog';
import { AppTopBar } from '../components/AppTopBar';
import {
  SafeArea,
  Screen,
  Card,
  PrimaryButton,
  SecondaryButton,
  Input,
  Row,
  Col,
  ChipSelect,
  DateField,
  Divider,
  Pill,
} from '../components/UI';
import { Colors, Spacing, Typography } from '../theme/colors';
import { generateId, formatKm } from '../utils/helpers';
import {
  MaintenanceCategory,
  MaintenanceTask,
  MAINTENANCE_CATEGORIES_LABELS,
  MAINTENANCE_CATEGORIES_SHORT,
} from '../types';

const CATEGORY_ORDER: MaintenanceCategory[] = Object.keys(
  MAINTENANCE_CATEGORIES_LABELS
) as MaintenanceCategory[];

export default function TaskFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ taskId?: string }>();
  const { state, dispatch, showToast } = useApp();
  const { confirm, confirmDialog } = useConfirm();
  const vehicles = useVehicles();

  const task = useMemo(
    () => (params.taskId ? state.tasks.find(t => t.id === params.taskId) ?? null : null),
    [params.taskId, state.tasks]
  );
  const isEditing = !!task;
  const vehicle = vehicles.find(v => v.id === task?.vehicleId) ?? vehicles[0];

  const [form, setForm] = useState({
    category: (task?.category ?? 'aceite') as MaintenanceCategory,
    name: task?.name ?? MAINTENANCE_CATEGORIES_LABELS.aceite,
    intervalKm: task?.intervalKm?.toString() ?? String(defaultIntervalFor('aceite').km),
    intervalMonths: task?.intervalMonths?.toString() ?? String(defaultIntervalFor('aceite').months),
    lastKm: task?.lastKm?.toString() ?? vehicle?.currentKm?.toString() ?? '0',
    lastDate: task?.lastDate ?? Date.now(),
    notes: task?.notes ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touchedCategory, setTouchedCategory] = useState(isEditing);

  // Al elegir categoría se rellenan nombre e intervalos automáticamente
  const handleCategory = (category: MaintenanceCategory) => {
    const def = defaultIntervalFor(category);
    setTouchedCategory(true);
    setForm(prev => ({
      ...prev,
      category,
      name: MAINTENANCE_CATEGORIES_LABELS[category],
      intervalKm: String(def.km),
      intervalMonths: String(def.months),
    }));
    setErrors(prev => ({ ...prev, category: '', name: '' }));
  };

  useEffect(() => {
    if (!vehicle) return;
    if (!isEditing) {
      setForm(prev => ({ ...prev, lastKm: vehicle.currentKm.toString() }));
    }
  }, [vehicle?.id, isEditing]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Nombre requerido';
    if (!form.intervalKm || parseInt(form.intervalKm) <= 0) errs.intervalKm = 'Intervalo km inválido';
    if (!form.intervalMonths || parseInt(form.intervalMonths) <= 0)
      errs.intervalMonths = 'Intervalo meses inválido';
    if (!form.lastKm || parseInt(form.lastKm) < 0) errs.lastKm = 'Km inválido';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate() || !vehicle) return;
    const now = Date.now();
    const lastKm = parseInt(form.lastKm);
    const intervalKm = parseInt(form.intervalKm);
    const intervalMonths = parseInt(form.intervalMonths);

    const t: MaintenanceTask = {
      id: task?.id ?? generateId(),
      vehicleId: vehicle.id,
      createdAt: task?.createdAt ?? now,
      category: form.category,
      name: form.name.trim(),
      intervalKm,
      intervalMonths,
      lastKm,
      lastDate: form.lastDate,
      nextKm: lastKm + intervalKm,
      nextDate: form.lastDate + intervalMonths * 30 * 24 * 60 * 60 * 1000,
      status: 'ok',
      notes: form.notes.trim() || undefined,
      autoInterval: touchedCategory ? task?.autoInterval : true,
      updatedAt: now,
    };

    dispatch({ type: 'UPSERT_TASK', payload: t });
    router.back();
  };

  const handleDelete = async () => {
    if (!task) return;
    const ok = await confirm({
      title: 'Eliminar tarea',
      message: '¿Eliminar esta tarea?',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    dispatch({ type: 'DELETE_TASK', payload: task.id });
    showToast('Tarea eliminada', 'ok');
    router.back();
  };

  const nextKm = parseInt(form.lastKm || '0') + parseInt(form.intervalKm || '0');

  return (
    <SafeArea>
      <AppTopBar title={isEditing ? 'Editar mantenimiento' : 'Nuevo mantenimiento'} />
      <Screen>
        <Card>
          <ChipSelect
            label="Categoría"
            options={CATEGORY_ORDER.map(c => ({ value: c, label: MAINTENANCE_CATEGORIES_SHORT[c] }))}
            value={form.category}
            onChange={handleCategory}
          />

          <Input
            label="Nombre de la tarea"
            value={form.name}
            onChangeText={t => setForm({ ...form, name: t })}
            placeholder="Ej: Cambio de aceite"
            error={errors.name}
            hint="Se rellena automáticamente según la categoría"
          />

          <Row style={{ gap: Spacing.md }}>
            <Col>
              <Input
                label="Intervalo km"
                value={form.intervalKm}
                onChangeText={t => setForm({ ...form, intervalKm: t })}
                keyboardType="numeric"
                error={errors.intervalKm}
              />
            </Col>
            <Col>
              <Input
                label="Intervalo meses"
                value={form.intervalMonths}
                onChangeText={t => setForm({ ...form, intervalMonths: t })}
                keyboardType="numeric"
                error={errors.intervalMonths}
              />
            </Col>
          </Row>

          <Input
            label="Km del último cambio"
            value={form.lastKm}
            onChangeText={t => setForm({ ...form, lastKm: t })}
            keyboardType="numeric"
            error={errors.lastKm}
            hint={`Kilometraje actual del vehículo: ${formatKm(vehicle?.currentKm ?? 0)} km`}
          />

          <DateField
            label="Fecha del último cambio"
            value={form.lastDate}
            onChange={ts => setForm({ ...form, lastDate: ts })}
          />

          <Input
            label="Notas (opcional)"
            value={form.notes}
            onChangeText={t => setForm({ ...form, notes: t })}
            placeholder="Observaciones..."
          />

          <Divider />

          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>
              PRÓXIMO CAMBIO
            </Text>
            <Pill variant="accent">{formatKm(nextKm)} KM</Pill>
          </Row>

          <Row style={{ gap: Spacing.md, marginTop: Spacing.lg }}>
            <PrimaryButton label={isEditing ? 'Guardar' : 'Crear tarea'} icon="✓" onPress={handleSubmit} style={{ flex: 1 }} />
            <SecondaryButton label="Cancelar" onPress={() => router.back()} style={{ flex: 1 }} />
          </Row>
          {isEditing && (
            <SecondaryButton
              label="Eliminar tarea"
              onPress={handleDelete}
              style={{ marginTop: Spacing.md, borderColor: Colors.danger }}
            />
          )}
        </Card>
      </Screen>
      {confirmDialog}
    </SafeArea>
  );
}
