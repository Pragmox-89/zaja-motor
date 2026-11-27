/** Formulario de Repuesto (crear/editar) */

import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp, useVehicles } from '../context/AppContext';
import { SafeArea, Screen, Card, PrimaryButton, SecondaryButton, Input, TopBar, Row, Col } from '../components/UI';
import { Colors, Spacing, Typography } from '../theme/colors';
import { generateId } from '../utils/helpers';
import { MaintenanceCategory } from '../types';

export default function PartFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ part?: string }>();
  const { state, dispatch } = useApp();
  const vehicles = useVehicles();
  const part = params.part ? JSON.parse(params.part) : null;
  const isEditing = !!part;
  const vehicle = vehicles.find(v => v.id === part?.vehicleId) || vehicles[0];
  const settings = state.settings;

  const [form, setForm] = useState({
    commercialName: part?.commercialName || '',
    category: part?.category || '',
    installKm: part?.installKm?.toString() || vehicle?.currentKm?.toString() || '',
    installDate: part?.installDate?.toString() || Date.now().toString(),
    intervalKm: part?.intervalKm?.toString() || '',
    intervalMonths: part?.intervalMonths?.toString() || '',
    brand: part?.brand || '',
    partNumber: part?.partNumber || '',
    price: part?.price?.toString() || '',
    notes: part?.notes || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.commercialName.trim()) errs.commercialName = 'Nombre comercial requerido';
    if (!form.installKm || parseInt(form.installKm) < 0) errs.installKm = 'Km instalación inválido';
    if (!form.intervalKm || parseInt(form.intervalKm) <= 0) errs.intervalKm = 'Intervalo km requerido';
    if (!form.intervalMonths || parseInt(form.intervalMonths) <= 0) errs.intervalMonths = 'Intervalo meses requerido';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate() || !vehicle) return;
    const now = Date.now();
    const p = isEditing ? { ...part } : { id: generateId(), vehicleId: vehicle.id, createdAt: now };
    p.commercialName = form.commercialName.trim();
    p.category = form.category as MaintenanceCategory || undefined;
    p.installKm = parseInt(form.installKm);
    p.installDate = parseInt(form.installDate);
    p.intervalKm = parseInt(form.intervalKm);
    p.intervalMonths = parseInt(form.intervalMonths);
    p.brand = form.brand.trim() || undefined;
    p.partNumber = form.partNumber.trim() || undefined;
    p.price = form.price ? parseFloat(form.price) : undefined;
    p.notes = form.notes.trim() || undefined;
    p.nextKm = p.installKm + p.intervalKm;
    p.nextDate = p.installDate + p.intervalMonths * 30 * 24 * 60 * 60 * 1000;
    const kmLeft = p.nextKm - vehicle.currentKm;
    const daysLeft = Math.ceil((p.nextDate - Date.now()) / (24 * 60 * 60 * 1000));
    if (kmLeft <= 0 || daysLeft <= 0) p.status = 'overdue';
    else if (kmLeft <= settings.notifySoonKm || daysLeft <= settings.notifySoonDays) p.status = 'soon';
    else p.status = 'ok';
    p.updatedAt = now;
    dispatch({ type: 'UPSERT_PART', payload: p });
    router.back();
  };

  return (
    <SafeArea>
      <TopBar title={isEditing ? 'Editar repuesto' : 'Registrar repuesto'} />
      <Screen>
        <Card>
          <Input label="Nombre comercial (Perú)" value={form.commercialName} onChangeText={t => setForm({ ...form, commercialName: t })} placeholder="Ej: Pastilla freno Bosch BP123" error={errors.commercialName} />
          <Input label="Categoría (opcional)" value={form.category} onChangeText={t => setForm({ ...form, category: t })} placeholder="pastillas_freno_del, filtro_aceite, etc." />
          <Row style={{ gap: Spacing.md }}>
            <Col>
              <Input label="Km instalación" value={form.installKm} onChangeText={t => setForm({ ...form, installKm: t })} placeholder={vehicle?.currentKm?.toString() || '0'} keyboardType="numeric" error={errors.installKm} />
            </Col>
            <Col>
              <Input label="Fecha instalación (timestamp)" value={form.installDate} onChangeText={t => setForm({ ...form, installDate: t })} placeholder={Date.now().toString()} keyboardType="numeric" />
            </Col>
          </Row>
          <Row style={{ gap: Spacing.md }}>
            <Col>
              <Input label="Intervalo km" value={form.intervalKm} onChangeText={t => setForm({ ...form, intervalKm: t })} placeholder="30000" keyboardType="numeric" error={errors.intervalKm} />
            </Col>
            <Col>
              <Input label="Intervalo meses" value={form.intervalMonths} onChangeText={t => setForm({ ...form, intervalMonths: t })} placeholder="24" keyboardType="numeric" error={errors.intervalMonths} />
            </Col>
          </Row>
          <Input label="Marca (opcional)" value={form.brand} onChangeText={t => setForm({ ...form, brand: t })} placeholder="Bosch, Akebono, TRW, Mann, etc." />
          <Input label="Número de parte (opcional)" value={form.partNumber} onChangeText={t => setForm({ ...form, partNumber: t })} placeholder="BP123, 1457433780, etc." />
          <Input label="Precio S/ (opcional)" value={form.price} onChangeText={t => setForm({ ...form, price: t })} placeholder="180.00" keyboardType="decimal-pad" />
          <Input label="Notas (opcional)" value={form.notes} onChangeText={t => setForm({ ...form, notes: t })} placeholder="Observaciones..." />
          <Row style={{ gap: Spacing.md, marginTop: Spacing.md }}>
            <PrimaryButton label={isEditing ? 'Guardar' : 'Registrar'} onPress={handleSubmit} style={{ flex: 1 }} />
            <SecondaryButton label="Cancelar" onPress={() => router.back()} style={{ flex: 1 }} />
          </Row>
        </Card>
      </Screen>
    </SafeArea>
  );
}