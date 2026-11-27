/** Formulario de Tarea de Mantenimiento (crear/editar) */

import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp, useVehicles } from '../context/AppContext';
import { SafeArea, Screen, Card, PrimaryButton, SecondaryButton, Input, TopBar, Row, Col } from '../components/UI';
import { Colors, Spacing, Typography } from '../theme/colors';
import { generateId } from '../utils/helpers';
import { MaintenanceCategory, MAINTENANCE_CATEGORIES_LABELS } from '../types';

export default function TaskFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ task?: string }>();
  const { state, dispatch } = useApp();
  const vehicles = useVehicles();
  const task = params.task ? JSON.parse(params.task) : null;
  const isEditing = !!task;
  const vehicle = vehicles.find(v => v.id === task?.vehicleId) || vehicles[0];

  const [form, setForm] = useState({
    category: task?.category || '',
    name: task?.name || '',
    intervalKm: task?.intervalKm?.toString() || '',
    intervalMonths: task?.intervalMonths?.toString() || '',
    lastKm: task?.lastKm?.toString() || vehicle?.currentKm?.toString() || '',
    lastDate: task?.lastDate?.toString() || Date.now().toString(),
    notes: task?.notes || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.category) errs.category = 'Categoría requerida';
    if (!form.name.trim()) errs.name = 'Nombre requerido';
    if (!form.intervalKm || parseInt(form.intervalKm) <= 0) errs.intervalKm = 'Intervalo km requerido';
    if (!form.intervalMonths || parseInt(form.intervalMonths) <= 0) errs.intervalMonths = 'Intervalo meses requerido';
    if (!form.lastKm || parseInt(form.lastKm) < 0) errs.lastKm = 'Km último inválido';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate() || !vehicle) return;
    const now = Date.now();
    const t = isEditing ? { ...task } : { id: generateId(), vehicleId: vehicle.id, createdAt: now };
    t.category = form.category as MaintenanceCategory;
    t.name = form.name.trim();
    t.intervalKm = parseInt(form.intervalKm);
    t.intervalMonths = parseInt(form.intervalMonths);
    t.lastKm = parseInt(form.lastKm);
    t.lastDate = parseInt(form.lastDate);
    t.notes = form.notes.trim() || undefined;
    t.nextKm = t.lastKm + t.intervalKm;
    t.nextDate = t.lastDate + t.intervalMonths * 30 * 24 * 60 * 60 * 1000;
    t.status = 'ok';
    t.updatedAt = now;
    dispatch({ type: 'UPSERT_TASK', payload: t });
    router.back();
  };

  const categories = Object.keys(MAINTENANCE_CATEGORIES_LABELS) as MaintenanceCategory[];

  return (
    <SafeArea>
      <TopBar title={isEditing ? 'Editar mantenimiento' : 'Nuevo mantenimiento'} />
      <Screen>
        <Card>
          <Input label="Categoría" value={form.category} onChangeText={t => setForm({ ...form, category: t })} placeholder="Selecciona categoría" error={errors.category} />
          <Input label="Nombre" value={form.name} onChangeText={t => setForm({ ...form, name: t })} placeholder="Ej: Cambio de aceite" error={errors.name} />
          <Row style={{ gap: Spacing.md }}>
            <Col>
              <Input label="Intervalo km" value={form.intervalKm} onChangeText={t => setForm({ ...form, intervalKm: t })} placeholder="5000" keyboardType="numeric" error={errors.intervalKm} />
            </Col>
            <Col>
              <Input label="Intervalo meses" value={form.intervalMonths} onChangeText={t => setForm({ ...form, intervalMonths: t })} placeholder="6" keyboardType="numeric" error={errors.intervalMonths} />
            </Col>
          </Row>
          <Input label="Km último cambio" value={form.lastKm} onChangeText={t => setForm({ ...form, lastKm: t })} placeholder={vehicle?.currentKm?.toString() || '0'} keyboardType="numeric" error={errors.lastKm} />
          <Input label="Fecha último (timestamp)" value={form.lastDate} onChangeText={t => setForm({ ...form, lastDate: t })} placeholder={Date.now().toString()} keyboardType="numeric" />
          <Input label="Notas (opcional)" value={form.notes} onChangeText={t => setForm({ ...form, notes: t })} placeholder="Observaciones..." />
          <Row style={{ gap: Spacing.md, marginTop: Spacing.md }}>
            <PrimaryButton label={isEditing ? 'Guardar' : 'Crear'} onPress={handleSubmit} style={{ flex: 1 }} />
            <SecondaryButton label="Cancelar" onPress={() => router.back()} style={{ flex: 1 }} />
          </Row>
        </Card>
      </Screen>
    </SafeArea>
  );
}