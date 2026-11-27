/** Repuestos — Lista de piezas instaladas + formulario */

import React, { useEffect, useState } from 'react';
import { Alert, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp, useVehicles, useParts } from '../../context/AppContext';
import { SafeArea, Screen, Section, Card, PrimaryButton, SecondaryButton, GhostButton, Pill, GearIcon, TopBar, Row, Col, Divider, Input } from '../../components/UI';
import { Colors, Spacing, Typography } from '../../theme/colors';
import { formatKm, formatDate, getPartStatus, generateId } from '../../utils/helpers';
import { MaintenanceCategory, MAINTENANCE_CATEGORIES_LABELS } from '../../types';

export default function RepuestosScreen() {
  const router = useRouter();
  const { state, dispatch } = useApp();
  const vehicles = useVehicles();
  const parts = useParts();
  const settings = state.settings;

  const [selectedVehicleId, setSelectedVehicleId] = useState(vehicles[0]?.id || '');
  const [showForm, setShowForm] = useState(false);
  const [editingPart, setEditingPart] = useState<any>(null);

  const vehicle = vehicles.find(v => v.id === selectedVehicleId);
  const vehicleParts = parts.filter(p => p.vehicleId === selectedVehicleId);

  useEffect(() => {
    if (!vehicle) return;
    const now = Date.now();
    vehicleParts.forEach(p => {
      const nextKm = p.installKm + p.intervalKm;
      const nextDate = p.installDate + p.intervalMonths * 30 * 24 * 60 * 60 * 1000;
      const status = getPartStatus(p, vehicle.currentKm, settings.notifySoonKm, settings.notifySoonDays);
      if (status !== p.status || nextKm !== p.nextKm || nextDate !== p.nextDate) {
        dispatch({ type: 'UPSERT_PART', payload: { ...p, nextKm, nextDate, status, updatedAt: Date.now() } });
      }
    });
  }, [vehicle?.currentKm, settings.notifySoonKm, settings.notifySoonDays]);

  const formState = {
    commercialName: editingPart?.commercialName || '',
    category: editingPart?.category || '',
    installKm: editingPart?.installKm?.toString() || (vehicle?.currentKm?.toString() || ''),
    installDate: editingPart?.installDate?.toString() || Date.now().toString(),
    intervalKm: editingPart?.intervalKm?.toString() || '',
    intervalMonths: editingPart?.intervalMonths?.toString() || '',
    brand: editingPart?.brand || '',
    partNumber: editingPart?.partNumber || '',
    price: editingPart?.price?.toString() || '',
    notes: editingPart?.notes || '',
  };
  const [form, setForm] = useState(formState);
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
    const part = editingPart ? { ...editingPart } : { id: generateId(), vehicleId: vehicle.id, createdAt: now };
    part.commercialName = form.commercialName.trim();
    part.category = form.category as MaintenanceCategory || undefined;
    part.installKm = parseInt(form.installKm);
    part.installDate = parseInt(form.installDate);
    part.intervalKm = parseInt(form.intervalKm);
    part.intervalMonths = parseInt(form.intervalMonths);
    part.brand = form.brand.trim() || undefined;
    part.partNumber = form.partNumber.trim() || undefined;
    part.price = form.price ? parseFloat(form.price) : undefined;
    part.notes = form.notes.trim() || undefined;
    part.nextKm = part.installKm + part.intervalKm;
    part.nextDate = part.installDate + part.intervalMonths * 30 * 24 * 60 * 60 * 1000;
    part.status = getPartStatus(part, vehicle.currentKm, settings.notifySoonKm, settings.notifySoonDays);
    part.updatedAt = now;
    dispatch({ type: 'UPSERT_PART', payload: part });
    resetForm();
    setShowForm(false);
  };

  const resetForm = () => {
    setEditingPart(null);
    setForm({
      commercialName: '',
      category: '',
      installKm: vehicle?.currentKm?.toString() || '',
      installDate: Date.now().toString(),
      intervalKm: '',
      intervalMonths: '',
      brand: '',
      partNumber: '',
      price: '',
      notes: '',
    });
    setErrors({});
  };

  const handleDelete = (id: string) => {
    Alert.alert('Eliminar repuesto', '¿Seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => dispatch({ type: 'DELETE_PART', payload: id }) },
    ]);
  };

  const handleEdit = (p: any) => {
    setEditingPart(p);
    setForm({
      commercialName: p.commercialName,
      category: p.category || '',
      installKm: p.installKm.toString(),
      installDate: p.installDate.toString(),
      intervalKm: p.intervalKm.toString(),
      intervalMonths: p.intervalMonths.toString(),
      brand: p.brand || '',
      partNumber: p.partNumber || '',
      price: p.price?.toString() || '',
      notes: p.notes || '',
    });
    setShowForm(true);
  };

  const grouped = {
    overdue: vehicleParts.filter(p => p.status === 'overdue'),
    soon: vehicleParts.filter(p => p.status === 'soon'),
    ok: vehicleParts.filter(p => p.status === 'ok'),
  };

  if (!vehicle) {
    return (
      <SafeArea>
        <Screen>
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <GearIcon size={48} />
            <Text style={{ ...Typography.h2, color: Colors.text, marginTop: Spacing.md }}>Sin vehículo</Text>
            <Text style={{ ...Typography.body, color: Colors.textMuted, marginTop: Spacing.xs, textAlign: 'center' }}>
              Selecciona un vehículo en la pestaña Vehículos.
            </Text>
          </Card>
        </Screen>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <TopBar title="Repuestos" action={
        <TouchableOpacity onPress={() => { resetForm(); setShowForm(true); }}>
          <Text style={{ ...Typography.button, color: Colors.accent }}>＋</Text>
        </TouchableOpacity>
      } />
      <Screen>
        {vehicles.length > 1 && (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.lg }}>
            <GearIcon size={24} />
            <Col>
              <Text style={{ ...Typography.caption, color: Colors.textMuted }}>Vehículo activo</Text>
              <Text style={{ ...Typography.body, color: Colors.text }}>{vehicle.brand} {vehicle.model} · {vehicle.plate}</Text>
            </Col>
            <TouchableOpacity onPress={() => router.push('/vehiculos')}>
              <Text style={{ ...Typography.caption, color: Colors.accent }}>Cambiar</Text>
            </TouchableOpacity>
          </Card>
        )}

        {showForm && (
          <Card style={{ marginBottom: Spacing.lg }}>
            <Text style={{ ...Typography.h3, color: Colors.text, marginBottom: Spacing.md }}>
              {editingPart ? 'Editar repuesto' : 'Registrar repuesto instalado'}
            </Text>
            <Input label="Nombre comercial (Perú)" value={form.commercialName} onChangeText={t => setForm({ ...form, commercialName: t })} placeholder="Ej: Pastilla freno Bosch BP123" error={errors.commercialName} />
            <Input label="Categoría (opcional)" value={form.category} onChangeText={t => setForm({ ...form, category: t })} placeholder="pastillas_freno_del, filtro_aceite, etc." />
            <Row style={{ gap: Spacing.md }}>
              <Col>
                <Input label="Km instalación" value={form.installKm} onChangeText={t => setForm({ ...form, installKm: t })} placeholder={vehicle.currentKm.toString()} keyboardType="numeric" error={errors.installKm} />
              </Col>
              <Col>
                <Input label="Fecha instalación" value={form.installDate} onChangeText={t => setForm({ ...form, installDate: t })} placeholder={Date.now().toString()} keyboardType="numeric" />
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
              <PrimaryButton label={editingPart ? 'Guardar' : 'Registrar'} onPress={handleSubmit} style={{ flex: 1 }} />
              <SecondaryButton label="Cancelar" onPress={() => { setShowForm(false); resetForm(); }} style={{ flex: 1 }} />
            </Row>
          </Card>
        )}

        {grouped.overdue.length > 0 && (
          <Section title={`Por reemplazar (${grouped.overdue.length})`}>
            {grouped.overdue.map(part => (
              <Card key={part.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md, marginBottom: Spacing.sm }}>
                <Col>
                  <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
                    <GearIcon size={18} />
                    <Text style={{ ...Typography.body, color: Colors.text }}>{part.commercialName}</Text>
                  </Row>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted, marginTop: 2 }}>
                    {part.category ? MAINTENANCE_CATEGORIES_LABELS[part.category] + ' · ' : ''}
                    Instalado a {formatKm(part.installKm)} km · Vencido hace {formatKm(Math.abs(part.nextKm - vehicle.currentKm))} km
                  </Text>
                </Col>
                <Row style={{ gap: Spacing.xs }}>
                  <Pill variant="overdue">VENCIDO</Pill>
                  <GhostButton label="Editar" onPress={() => handleEdit(part)} style={{ paddingHorizontal: Spacing.sm }} />
                  <GhostButton label="Eliminar" onPress={() => handleDelete(part.id)} style={{ paddingHorizontal: Spacing.sm }} />
                </Row>
              </Card>
            ))}
          </Section>
        )}

        {grouped.soon.length > 0 && (
          <Section title={`Próximos (${grouped.soon.length})`}>
            {grouped.soon.map(part => (
              <Card key={part.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md, marginBottom: Spacing.sm }}>
                <Col>
                  <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
                    <GearIcon size={18} />
                    <Text style={{ ...Typography.body, color: Colors.text }}>{part.commercialName}</Text>
                  </Row>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted, marginTop: 2 }}>
                    {part.category ? MAINTENANCE_CATEGORIES_LABELS[part.category] + ' · ' : ''}
                    Faltan {formatKm(Math.max(0, part.nextKm - vehicle.currentKm))} km · {formatDate(part.nextDate)}
                  </Text>
                </Col>
                <Row style={{ gap: Spacing.xs }}>
                  <Pill variant="soon">PRONTO</Pill>
                  <GhostButton label="Editar" onPress={() => handleEdit(part)} style={{ paddingHorizontal: Spacing.sm }} />
                  <GhostButton label="Eliminar" onPress={() => handleDelete(part.id)} style={{ paddingHorizontal: Spacing.sm }} />
                </Row>
              </Card>
            ))}
          </Section>
        )}

        {grouped.ok.length > 0 && (
          <Section title={`Al día (${grouped.ok.length})`}>
            {grouped.ok.map(part => (
              <Card key={part.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md, marginBottom: Spacing.sm }}>
                <Col>
                  <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
                    <GearIcon size={18} />
                    <Text style={{ ...Typography.body, color: Colors.text }}>{part.commercialName}</Text>
                  </Row>
                  <Text style={{ ...Typography.caption, color: Colors.textMuted, marginTop: 2 }}>
                    {part.category ? MAINTENANCE_CATEGORIES_LABELS[part.category] + ' · ' : ''}
                    Próximo en {formatKm(Math.max(0, part.nextKm - vehicle.currentKm))} km · {formatDate(part.nextDate)}
                  </Text>
                </Col>
                <Row style={{ gap: Spacing.xs }}>
                  <Pill variant="ok">OK</Pill>
                  <GhostButton label="Editar" onPress={() => handleEdit(part)} style={{ paddingHorizontal: Spacing.sm }} />
                  <GhostButton label="Eliminar" onPress={() => handleDelete(part.id)} style={{ paddingHorizontal: Spacing.sm }} />
                </Row>
              </Card>
            ))}
          </Section>
        )}

        {vehicleParts.length === 0 && !showForm && (
          <Card style={{ alignItems: 'center', padding: 40 }}>
            <GearIcon size={32} />
            <Text style={{ ...Typography.body, color: Colors.textMuted, marginTop: Spacing.sm, textAlign: 'center' }}>
              No hay repuestos registrados. Toca + para agregar el primero.
            </Text>
          </Card>
        )}
      </Screen>
    </SafeArea>
  );
}