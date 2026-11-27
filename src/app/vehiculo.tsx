/** Formulario de Vehículo (crear/editar) */

import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';
import { SafeArea, Screen, Card, PrimaryButton, SecondaryButton, Input, TopBar, Row, Col } from '../components/UI';
import { Colors, Spacing, Typography } from '../theme/colors';
import { generateId } from '../utils/helpers';

export default function VehicleFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicle?: string }>();
  const { dispatch } = useApp();
  const vehicle = params.vehicle ? JSON.parse(params.vehicle) : null;
  const isEditing = !!vehicle;

  const [form, setForm] = useState({
    brand: vehicle?.brand || '',
    model: vehicle?.model || '',
    year: vehicle?.year?.toString() || '',
    plate: vehicle?.plate || '',
    vin: vehicle?.vin || '',
    currentKm: vehicle?.currentKm?.toString() || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.brand.trim()) errs.brand = 'Marca requerida';
    if (!form.model.trim()) errs.model = 'Modelo requerido';
    if (!form.year || parseInt(form.year) < 1980 || parseInt(form.year) > new Date().getFullYear() + 1) errs.year = 'Año inválido';
    if (!form.plate.trim()) errs.plate = 'Placa requerida';
    if (!form.currentKm || parseInt(form.currentKm) < 0) errs.currentKm = 'Km inválido';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const now = Date.now();
    const v = isEditing ? { ...vehicle } : { id: generateId(), createdAt: now };
    v.brand = form.brand.trim();
    v.model = form.model.trim();
    v.year = parseInt(form.year);
    v.plate = form.plate.trim().toUpperCase();
    v.vin = form.vin.trim().toUpperCase() || undefined;
    v.currentKm = parseInt(form.currentKm);
    v.updatedAt = now;
    dispatch({ type: isEditing ? 'UPDATE_VEHICLE' : 'ADD_VEHICLE', payload: v });
    router.back();
  };

  return (
    <SafeArea>
      <TopBar title={isEditing ? 'Editar vehículo' : 'Nuevo vehículo'} />
      <Screen>
        <Card>
          <Input label="Marca" value={form.brand} onChangeText={t => setForm({ ...form, brand: t })} placeholder="Toyota, Honda, etc." error={errors.brand} />
          <Input label="Modelo" value={form.model} onChangeText={t => setForm({ ...form, model: t })} placeholder="Corolla, Civic, etc." error={errors.model} />
          <Row style={{ gap: Spacing.md }}>
            <Col>
              <Input label="Año" value={form.year} onChangeText={t => setForm({ ...form, year: t })} placeholder="2020" keyboardType="numeric" error={errors.year} />
            </Col>
            <Col>
              <Input label="Placa" value={form.plate} onChangeText={t => setForm({ ...form, plate: t })} placeholder="ABC-123" error={errors.plate} />
            </Col>
          </Row>
          <Input label="VIN (opcional)" value={form.vin} onChangeText={t => setForm({ ...form, vin: t })} placeholder="17 caracteres — bin tarjeta propiedad" />
          <Input label="Km actuales" value={form.currentKm} onChangeText={t => setForm({ ...form, currentKm: t })} placeholder="45230" keyboardType="numeric" error={errors.currentKm} />
          <Row style={{ gap: Spacing.md, marginTop: Spacing.md }}>
            <PrimaryButton label={isEditing ? 'Guardar' : 'Agregar'} onPress={handleSubmit} style={{ flex: 1 }} />
            <SecondaryButton label="Cancelar" onPress={() => router.back()} style={{ flex: 1 }} />
          </Row>
        </Card>
      </Screen>
    </SafeArea>
  );
}