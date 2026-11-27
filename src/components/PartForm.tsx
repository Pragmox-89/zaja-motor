/** Formulario de repuesto — intervalo y km de próximo cambio 100% automáticos */

import React, { useEffect, useMemo, useState } from 'react';
import { Text, Alert, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { autoCompletePart, suggestParts } from '../services/partsCatalog';
import {
  SafeArea,
  Screen,
  Card,
  PrimaryButton,
  SecondaryButton,
  Input,
  TopBar,
  Row,
  Col,
  DateField,
  Divider,
  Pill,
  ChipSelect,
  EmptyState,
} from './UI';
import { Colors, Spacing, Typography } from '../theme/colors';
import { formatKm, generateId, formatDate } from '../utils/helpers';
import {
  MaintenanceCategory,
  MAINTENANCE_CATEGORIES_LABELS,
  MAINTENANCE_CATEGORIES_SHORT,
  SparePart,
  Vehicle,
} from '../types';

const CATEGORY_ORDER: MaintenanceCategory[] = Object.keys(
  MAINTENANCE_CATEGORIES_LABELS
) as MaintenanceCategory[];

interface Props {
  vehicle: Vehicle | null;
  part?: SparePart | null;
  onSaved?: () => void;
  onCancel?: () => void;
}

export function PartForm({ vehicle, part, onSaved, onCancel }: Props) {
  const { dispatch } = useApp();
  const isEditing = !!part;

  const [form, setForm] = useState({
    commercialName: part?.commercialName ?? '',
    category: (part?.category ?? '') as MaintenanceCategory | '',
    installKm: part?.installKm?.toString() ?? vehicle?.currentKm?.toString() ?? '0',
    installDate: part?.installDate ?? Date.now(),
    intervalKm: part?.intervalKm?.toString() ?? '',
    intervalMonths: part?.intervalMonths?.toString() ?? '',
    brand: part?.brand ?? '',
    partNumber: part?.partNumber ?? '',
    price: part?.price?.toString() ?? '',
    notes: part?.notes ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [matched, setMatched] = useState(false);

  // ─── Autocompletado por nombre comercial ────────────────────────────────
  const auto = useMemo(() => {
    if (!form.commercialName.trim()) return null;
    return autoCompletePart(
      form.commercialName,
      parseInt(form.installKm || '0') || 0,
      form.installDate,
      vehicle?.usage === 'severe'
    );
  }, [form.commercialName, form.installKm, form.installDate, vehicle?.usage]);

  const suggestions = useMemo(
    () => suggestParts(form.commercialName, 8),
    [form.commercialName]
  );

  // Aplica el intervalo automático cuando se reconoce la pieza
  useEffect(() => {
    if (!auto?.matched || !auto.definition) return;
    setForm(prev => ({
      ...prev,
      category: auto.category ?? prev.category,
      intervalKm: String(auto.intervalKm),
      intervalMonths: String(auto.intervalMonths),
      brand: prev.brand || auto.suggestedBrand || '',
      notes: prev.notes || auto.notes || '',
    }));
    setMatched(true);
    Haptics.selectionAsync().catch(() => {});
  }, [auto?.matched, auto?.definition?.label]);

  const applySuggestion = (label: string, aliases: string[]) => {
    const suggestion = suggestions.find(s => s.label === label);
    if (!suggestion) return;
    const sample = aliases[0] ?? label;
    setForm(prev => ({
      ...prev,
      commercialName: prev.commercialName.trim() ? `${prev.commercialName} ${sample}` : sample,
    }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.commercialName.trim()) errs.commercialName = 'Nombre comercial requerido';
    if (!form.installKm || parseInt(form.installKm) < 0) errs.installKm = 'Km de instalación inválido';
    if (!form.intervalKm || parseInt(form.intervalKm) <= 0)
      errs.intervalKm = 'No se pudo determinar el intervalo — escríbelo';
    if (!form.intervalMonths || parseInt(form.intervalMonths) <= 0)
      errs.intervalMonths = 'No se pudo determinar el intervalo — escríbelo';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate() || !vehicle) return;
    const now = Date.now();
    const installKm = parseInt(form.installKm);
    const intervalKm = parseInt(form.intervalKm);
    const intervalMonths = parseInt(form.intervalMonths);

    const p: SparePart = {
      id: part?.id ?? generateId(),
      vehicleId: part?.vehicleId ?? vehicle.id,
      createdAt: part?.createdAt ?? now,
      commercialName: form.commercialName.trim(),
      category: (form.category as MaintenanceCategory) || undefined,
      installKm,
      installDate: form.installDate,
      intervalKm,
      intervalMonths,
      nextKm: installKm + intervalKm,
      nextDate: form.installDate + intervalMonths * 30 * 24 * 60 * 60 * 1000,
      brand: form.brand.trim() || undefined,
      partNumber: form.partNumber.trim() || undefined,
      price: form.price ? parseFloat(form.price) : undefined,
      notes: form.notes.trim() || undefined,
      autoInterval: matched,
      matchedLabel: auto?.definition?.label,
      status: 'ok',
      updatedAt: now,
    };

    dispatch({ type: 'UPSERT_PART', payload: p });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSaved?.();
  };

  const handleDelete = () => {
    if (!part) return;
    Alert.alert('Eliminar repuesto', `¿Eliminar "${part.commercialName}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'DELETE_PART', payload: part.id });
          onSaved?.();
        },
      },
    ]);
  };

  if (!vehicle) {
    return (
      <SafeArea>
        <TopBar title="Repuesto" />
        <Screen>
          <EmptyState
            title="Sin vehículo"
            message="Agrega un vehículo antes de registrar repuestos."
          />
        </Screen>
      </SafeArea>
    );
  }

  const installKm = parseInt(form.installKm || '0') || 0;
  const nextKm = installKm + (parseInt(form.intervalKm || '0') || 0);
  const nextDate = form.installDate + (parseInt(form.intervalMonths || '0') || 0) * 30 * 24 * 60 * 60 * 1000;

  return (
    <Card>
      <Input
        label="Nombre comercial (Perú)"
        value={form.commercialName}
        onChangeText={t => {
          setForm({ ...form, commercialName: t });
          setMatched(false);
        }}
        placeholder="Ej: Pastilla freno Bosch BP123"
        error={errors.commercialName}
        hint="Escribe como lo compras en el taller — el intervalo se calcula solo"
      />

      {/* Sugerencias del catálogo */}
      {suggestions.length > 0 && form.commercialName.trim().length >= 2 && (
        <View style={{ marginBottom: Spacing.md }}>
          <Text style={[Typography.captionBold, { color: Colors.textMuted, marginBottom: Spacing.xs }]}>
            SUGERENCIAS DEL CATÁLOGO
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
            {suggestions.slice(0, 6).map(s => (
              <SuggestionChip key={s.label} label={s.label} onPress={() => applySuggestion(s.label, s.match)} />
            ))}
          </View>
        </View>
      )}

      {/* Resultado del autocompletado */}
      {matched && auto?.matched && (
        <Card style={{ marginBottom: Spacing.md, backgroundColor: Colors.accentSoft, borderColor: Colors.accent }}>
          <Row style={{ gap: Spacing.sm }}>
            <Text style={{ fontSize: 18 }}>⚙</Text>
            <Col style={{ flex: 1 }}>
              <Text style={[Typography.bodyBold, { color: Colors.accent }]}>
                {auto.definition?.label}
              </Text>
              <Text style={[Typography.captionBold, { color: Colors.textMuted, marginTop: 2 }]}>
                VIDA ÚTIL: {formatKm(auto.intervalKm ?? 0)} KM · {auto.intervalMonths} MESES
              </Text>
            </Col>
            <Pill variant="accent">AUTO</Pill>
          </Row>
        </Card>
      )}

      <ChipSelect
        label="Categoría (automática)"
        options={CATEGORY_ORDER.map(c => ({ value: c, label: MAINTENANCE_CATEGORIES_SHORT[c] }))}
        value={(form.category as MaintenanceCategory) || null}
        onChange={v => setForm({ ...form, category: v })}
      />

      <Row style={{ gap: Spacing.md }}>
        <Col>
          <Input
            label="Km de instalación"
            value={form.installKm}
            onChangeText={t => setForm({ ...form, installKm: t })}
            keyboardType="numeric"
            error={errors.installKm}
            hint={`Actual: ${formatKm(vehicle.currentKm)} km`}
          />
        </Col>
        <Col>
          <Input
            label="Intervalo km"
            value={form.intervalKm}
            onChangeText={t => setForm({ ...form, intervalKm: t })}
            keyboardType="numeric"
            error={errors.intervalKm}
            editable={!matched}
            hint={matched ? 'Automático' : 'Editable'}
          />
        </Col>
      </Row>

      <Row style={{ gap: Spacing.md }}>
        <Col>
          <Input
            label="Intervalo meses"
            value={form.intervalMonths}
            onChangeText={t => setForm({ ...form, intervalMonths: t })}
            keyboardType="numeric"
            error={errors.intervalMonths}
            editable={!matched}
            hint={matched ? 'Automático' : 'Editable'}
          />
        </Col>
        <Col>
          <DateField
            label="Fecha de instalación"
            value={form.installDate}
            onChange={ts => setForm({ ...form, installDate: ts })}
          />
        </Col>
      </Row>

      <Input
        label="Marca (opcional)"
        value={form.brand}
        onChangeText={t => setForm({ ...form, brand: t })}
        placeholder="Bosch, Akebono, TRW, Mann..."
      />
      <Input
        label="Número de parte (opcional)"
        value={form.partNumber}
        onChangeText={t => setForm({ ...form, partNumber: t })}
        placeholder="BP123, 1457433780..."
      />
      <Input
        label="Precio S/ (opcional)"
        value={form.price}
        onChangeText={t => setForm({ ...form, price: t })}
        keyboardType="decimal-pad"
        placeholder="180.00"
      />
      <Input
        label="Notas (opcional)"
        value={form.notes}
        onChangeText={t => setForm({ ...form, notes: t })}
        placeholder="Observaciones..."
      />

      <Divider />

      {/* Vista previa del próximo cambio */}
      <Row style={{ justifyContent: 'space-between' }}>
        <Col>
          <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>PRÓXIMO CAMBIO</Text>
          <Text style={[Typography.h3, { color: Colors.accent, marginTop: 2 }]}>
            {formatKm(nextKm)} KM
          </Text>
        </Col>
        <Col style={{ alignItems: 'flex-end' }}>
          <Text style={[Typography.captionBold, { color: Colors.textMuted }]}>FECHA</Text>
          <Text style={[Typography.bodyBold, { color: Colors.text, marginTop: 4 }]}>
            {formatDate(nextDate)}
          </Text>
        </Col>
      </Row>

      <Row style={{ gap: Spacing.md, marginTop: Spacing.lg }}>
        <PrimaryButton
          label={isEditing ? 'Guardar' : 'Registrar repuesto'}
          icon="✓"
          onPress={handleSubmit}
          style={{ flex: 1 }}
        />
        {onCancel && <SecondaryButton label="Cancelar" onPress={onCancel} style={{ flex: 1 }} />}
      </Row>
      {isEditing && (
        <SecondaryButton
          label="Eliminar repuesto"
          onPress={handleDelete}
          style={{ marginTop: Spacing.md, borderColor: Colors.danger }}
        />
      )}
    </Card>
  );
}

function SuggestionChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Text
      onPress={onPress}
      suppressHighlighting
      style={{
        ...Typography.captionBold,
        color: Colors.accent,
        backgroundColor: Colors.surface2,
        borderWidth: 1,
        borderColor: Colors.line,
        borderRadius: 999,
        paddingVertical: 6,
        paddingHorizontal: 12,
        overflow: 'hidden',
      }}
    >
      {label}
    </Text>
  );
}
