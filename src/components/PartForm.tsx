/** Formulario de repuesto — intervalo y km de próximo cambio 100% automáticos */

import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { autoCompletePart, suggestParts } from '../services/partsCatalog';
import { useConfirm } from './ConfirmDialog';
import { AppTopBar } from './AppTopBar';
import {
  SafeArea,
  Screen,
  Card,
  PrimaryButton,
  SecondaryButton,
  Input,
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
  const { dispatch, showToast } = useApp();
  const { confirm, confirmDialog } = useConfirm();
  const isEditing = !!part;

  const [form, setForm] = useState({
    commercialName: part?.commercialName ?? '',
    category: (part?.category ?? '') as MaintenanceCategory | '',
    installKm: part?.installKm?.toString() ?? vehicle?.currentKm?.toString() ?? '0',
    installDate: part?.installDate ?? Date.now(),
    intervalKm: part?.intervalKm?.toString() ?? '',
    intervalMonths: part?.intervalMonths?.toString() ?? '',
    price: part?.price?.toString() ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [matched, setMatched] = useState(false);
  const [priceTier, setPriceTier] = useState<'economico' | 'intermedio' | 'premium' | null>(null);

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
    }));
    setMatched(true);
    setPriceTier(null);
    Haptics.selectionAsync().catch(() => {});
  }, [auto?.matched, auto?.definition?.label]);

  /**
   * Aplica una sugerencia del catálogo: el nombre escrito por el usuario se
   * REEMPLAZA por el nombre comercial que propone la app (no se concatena).
   */
  const applySuggestion = (label: string, aliases: string[]) => {
    const suggestion = suggestions.find(s => s.label === label);
    if (!suggestion) return;
    const sample = aliases[0] ?? label;
    setForm(prev => ({ ...prev, commercialName: sample }));
    setMatched(false);
    Haptics.selectionAsync().catch(() => {});
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.commercialName.trim()) errs.commercialName = 'Nombre comercial requerido';
    if (!form.installKm || parseInt(form.installKm) < 0) errs.installKm = 'Km de instalación inválido';
    if (!form.intervalKm || parseInt(form.intervalKm) <= 0)
      errs.intervalKm = 'No se pudo determinar el intervalo — escríbelo';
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
      brand: part?.brand,          // se conserva si venía de datos previos
      partNumber: part?.partNumber,
      price: form.price ? parseFloat(form.price) : undefined,
      notes: part?.notes,          // se conserva si venía de datos previos
      autoInterval: matched,
      matchedLabel: auto?.definition?.label,
      status: 'ok',
      updatedAt: now,
    };

    dispatch({ type: 'UPSERT_PART', payload: p });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSaved?.();
  };

  const handleDelete = async () => {
    if (!part) return;
    const ok = await confirm({
      title: 'Eliminar repuesto',
      message: `¿Eliminar "${part.commercialName}"?`,
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    dispatch({ type: 'DELETE_PART', payload: part.id });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    showToast('Repuesto eliminado', 'ok');
    onSaved?.();
  };

  if (!vehicle) {
    return (
      <SafeArea>
        <AppTopBar title="Repuesto" />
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
    <>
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
          <Text style={[Typography.caption, { color: Colors.textDim, marginBottom: Spacing.sm }]}>
            Toca una sugerencia para reemplazar el nombre y calcular el intervalo.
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

      <DateField
        label="Fecha de instalación"
        value={form.installDate}
        onChange={ts => setForm({ ...form, installDate: ts })}
      />

      <Input
        label="Intervalo meses"
        value={form.intervalMonths}
        onChangeText={t => setForm({ ...form, intervalMonths: t })}
        keyboardType="numeric"
        error={errors.intervalMonths}
        editable={!matched}
        hint={matched ? 'Automático según el catálogo' : 'Editable'}
      />

      <View>
        <Text style={[Typography.captionBold, { color: Colors.textMuted, marginBottom: Spacing.xs, textTransform: 'uppercase', letterSpacing: 0.9 }]}>
          Precios de referencia (automáticos)
        </Text>
        {auto?.matched && auto.priceTiers ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
            {(['economico', 'intermedio', 'premium'] as const).map(tier => {
              const labels = { economico: 'Económico', intermedio: 'Intermedio', premium: 'Premium' };
              const val = auto.priceTiers![tier];
              const min = val.split('–')[0].replace('S/', '');
              const selected = priceTier === tier;
              return (
                <Text
                  key={tier}
                  onPress={() => {
                    setPriceTier(tier);
                    setForm(prev => ({ ...prev, price: min }));
                  }}
                  suppressHighlighting
                  style={{
                    ...Typography.captionBold,
                    color: selected ? Colors.accentText : Colors.accent,
                    backgroundColor: selected ? Colors.accent : Colors.surface2,
                    borderWidth: 1,
                    borderColor: selected ? Colors.accent : Colors.line,
                    borderRadius: 999,
                    paddingVertical: 7,
                    paddingHorizontal: 12,
                    overflow: 'hidden',
                  }}
                >
                  {labels[tier]} {val}
                </Text>
              );
            })}
          </View>
        ) : (
          <Text style={[Typography.caption, { color: Colors.textDim }]}>
            Escribe el nombre del repuesto para ver precios de referencia
          </Text>
        )}
        <View style={{ marginTop: Spacing.sm }}>
          <Input
            label="Precio S/ (opcional)"
            value={form.price}
            onChangeText={t => {
              setForm({ ...form, price: t });
              setPriceTier(null);
            }}
            keyboardType="decimal-pad"
            placeholder="Ej: 85.00"
          />
        </View>
      </View>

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
    {confirmDialog}
    </>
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
