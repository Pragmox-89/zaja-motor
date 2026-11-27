/** Vehículos — Lista y gestión */

import React, { useState } from 'react';
import { Alert, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp, useVehicles } from '../../context/AppContext';
import { SafeArea, Screen, Section, Card, PrimaryButton, SecondaryButton, GhostButton, VehicleBadge, TopBar, Row, Col, Divider, Input } from '../../components/UI';
import { Colors, Spacing, Typography } from '../../theme/colors';
import { formatKm, formatDate, getInitials, generateId } from '../../utils/helpers';

export default function VehiculosScreen() {
  const router = useRouter();
  const { state, dispatch } = useApp();
  const vehicles = useVehicles();
  const [showForm, setShowForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<any>(null);

  const formState = {
    brand: editingVehicle?.brand || '',
    model: editingVehicle?.model || '',
    year: editingVehicle?.year?.toString() || '',
    plate: editingVehicle?.plate || '',
    vin: editingVehicle?.vin || '',
    currentKm: editingVehicle?.currentKm?.toString() || '',
  };
  const [form, setForm] = useState(formState);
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
    const vehicle = editingVehicle ? { ...editingVehicle } : { id: generateId(), createdAt: Date.now() };
    vehicle.brand = form.brand.trim();
    vehicle.model = form.model.trim();
    vehicle.year = parseInt(form.year);
    vehicle.plate = form.plate.trim().toUpperCase();
    vehicle.vin = form.vin.trim().toUpperCase() || undefined;
    vehicle.currentKm = parseInt(form.currentKm);
    vehicle.updatedAt = Date.now();
    dispatch({ type: editingVehicle ? 'UPDATE_VEHICLE' : 'ADD_VEHICLE', payload: vehicle });
    resetForm();
    setShowForm(false);
  };

  const resetForm = () => {
    setEditingVehicle(null);
    setForm({ brand: '', model: '', year: '', plate: '', vin: '', currentKm: '' });
    setErrors({});
  };

  const handleDelete = (id: string) => {
    Alert.alert('Eliminar vehículo', '¿Seguro que quieres eliminar este vehículo y todos sus datos?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => dispatch({ type: 'DELETE_VEHICLE', payload: id }) },
    ]);
  };

  const handleEdit = (v: any) => {
    setEditingVehicle(v);
    setForm({
      brand: v.brand,
      model: v.model,
      year: v.year.toString(),
      plate: v.plate,
      vin: v.vin || '',
      currentKm: v.currentKm.toString(),
    });
    setShowForm(true);
  };

  return (
    <SafeArea>
      <TopBar title="Mis Vehículos" action={
        <TouchableOpacity onPress={() => { setEditingVehicle(null); resetForm(); setShowForm(true); }}>
          <Text style={{ ...Typography.button, color: Colors.accent }}>＋</Text>
        </TouchableOpacity>
      } />
      <Screen>
        {showForm && (
          <Card style={{ marginBottom: Spacing.lg }}>
            <Text style={{ ...Typography.h3, color: Colors.text, marginBottom: Spacing.md }}>
              {editingVehicle ? 'Editar vehículo' : 'Nuevo vehículo'}
            </Text>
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
            <Input label="VIN (opcional)" value={form.vin} onChangeText={t => setForm({ ...form, vin: t })} placeholder="17 caracteres" />
            <Input label="Km actuales" value={form.currentKm} onChangeText={t => setForm({ ...form, currentKm: t })} placeholder="45230" keyboardType="numeric" error={errors.currentKm} />
            <Row style={{ gap: Spacing.md, marginTop: Spacing.md }}>
              <PrimaryButton label={editingVehicle ? 'Guardar' : 'Agregar'} onPress={handleSubmit} style={{ flex: 1 }} />
              <SecondaryButton label="Cancelar" onPress={() => { setShowForm(false); resetForm(); }} style={{ flex: 1 }} />
            </Row>
          </Card>
        )}

        {vehicles.length === 0 && !showForm && (
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <Text style={{ ...Typography.h2, color: Colors.text, marginTop: Spacing.md }}>Sin vehículos registrados</Text>
            <Text style={{ ...Typography.body, color: Colors.textMuted, marginTop: Spacing.xs, textAlign: 'center' }}>
              Toca el botón + para agregar tu primer vehículo.
            </Text>
          </Card>
        )}

        {vehicles.map(v => (
          <Card key={v.id} style={{ marginBottom: Spacing.md }}>
            <Row style={{ alignItems: 'center', gap: Spacing.md }}>
              <VehicleBadge initials={getInitials(v.brand, v.model)} />
              <Col>
                <Text style={{ ...Typography.h3, color: Colors.text }}>{v.brand} {v.model}</Text>
                <Text style={{ ...Typography.caption, color: Colors.textMuted }}>
                  {v.year} · {v.plate} {v.vin ? `· VIN: ${v.vin.slice(-6)}` : ''}
                </Text>
              </Col>
              <Col style={{ alignItems: 'flex-end' }}>
                <Text style={{ ...Typography.h2, color: Colors.text, fontWeight: '600' }}>{formatKm(v.currentKm)}</Text>
                <Text style={{ ...Typography.caption, color: Colors.textMuted }}>km actuales</Text>
              </Col>
            </Row>
            <Divider style={{ marginVertical: Spacing.md }} />
            <Row style={{ gap: Spacing.sm }}>
              <GhostButton label="Editar" onPress={() => handleEdit(v)} style={{ flex: 1 }} />
              <GhostButton label="Eliminar" onPress={() => handleDelete(v.id)} style={{ flex: 1 }} />
              <GhostButton label="Mantenimiento" onPress={() => router.push('/mantenimiento')} style={{ flex: 1 }} />
              <GhostButton label="Repuestos" onPress={() => router.push('/repuestos')} style={{ flex: 1 }} />
            </Row>
          </Card>
        ))}
      </Screen>
    </SafeArea>
  );
}