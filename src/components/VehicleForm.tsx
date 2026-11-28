/** Formulario de vehículo — autocompletado online (NHTSA) y decodificación de VIN */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, Alert, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp, useConnectivityState } from '../context/AppContext';
import { fetchMakes, fetchModels, fetchVehicleByVin, MakeOption, ModelOption } from '../services/apiClient';
import {
  Card,
  PrimaryButton,
  SecondaryButton,
  Input,
  Row,
  Col,
  Divider,
  ChipSelect,
} from './UI';
import { Colors, Spacing, Typography } from '../theme/colors';
import { generateId } from '../utils/helpers';
import { Vehicle } from '../types';

interface Props {
  vehicle?: Vehicle | null;
  onSaved?: () => void;
  onCancel?: () => void;
}

export function VehicleForm({ vehicle, onSaved, onCancel }: Props) {
  const { dispatch } = useApp();
  const connectivity = useConnectivityState();
  const isEditing = !!vehicle;

  const [form, setForm] = useState({
    brand: vehicle?.brand ?? '',
    model: vehicle?.model ?? '',
    year: vehicle?.year?.toString() ?? '',
    plate: vehicle?.plate ?? '',
    vin: vehicle?.vin ?? '',
    currentKm: vehicle?.currentKm?.toString() ?? '',
    usage: vehicle?.usage ?? ('normal' as 'normal' | 'severe'),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [makes, setMakes] = useState<MakeOption[]>([]);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [decoding, setDecoding] = useState(false);
  const [decodedInfo, setDecodedInfo] = useState<string | null>(null);

  // ─── Cargar marcas online ───────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!connectivity.isInternetReachable) return;
      try {
        const list = await fetchMakes();
        if (alive) setMakes(list);
      } catch {
        // offline: se mantiene el texto libre
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, [connectivity.isInternetReachable]);

  // ─── Cargar modelos según la marca ──────────────────────────────────────
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!form.brand.trim() || !connectivity.isInternetReachable) {
        setModels([]);
        return;
      }
      try {
        const year = parseInt(form.year) || undefined;
        const list = await fetchModels(form.brand.trim(), year);
        if (alive) setModels(list);
      } catch {
        if (alive) setModels([]);
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, [form.brand, form.year, connectivity.isInternetReachable]);

  // ─── Decodificar VIN ────────────────────────────────────────────────────
  const handleDecodeVin = useCallback(async () => {
    const vin = form.vin.trim().toUpperCase();
    if (vin.length !== 17) {
      setErrors(prev => ({ ...prev, vin: 'El VIN debe tener 17 caracteres' }));
      return;
    }
    setDecoding(true);
    setErrors(prev => ({ ...prev, vin: '' }));
    try {
      const decoded = await fetchVehicleByVin(vin);
      if (!decoded) {
        Alert.alert('VIN no reconocido', 'No pudimos leer ese VIN. Revísalo o escríbelo manualmente.');
        return;
      }
      setForm(prev => ({
        ...prev,
        brand: decoded.make || prev.brand,
        model: decoded.model || prev.model,
        year: decoded.year ? String(decoded.year) : prev.year,
      }));
      setDecodedInfo(
        [decoded.make, decoded.model, decoded.year, decoded.engine, decoded.fuelType]
          .filter(Boolean)
          .join(' · ')
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      Alert.alert('Sin conexión', 'No se pudo consultar el VIN. Intenta de nuevo con internet.');
    } finally {
      setDecoding(false);
    }
  }, [form.vin]);

  const validate = () => {
    const errs: Record<string, string> = {};
    const year = parseInt(form.year);
    const currentYear = new Date().getFullYear();
    if (!form.brand.trim()) errs.brand = 'Marca requerida';
    if (!form.model.trim()) errs.model = 'Modelo requerido';
    if (!form.year || year < 1980 || year > currentYear + 1) errs.year = 'Año inválido';
    if (!form.plate.trim()) errs.plate = 'Placa requerida';
    if (form.vin.trim() && form.vin.trim().length !== 17) errs.vin = 'El VIN debe tener 17 caracteres';
    if (!form.currentKm || parseInt(form.currentKm) < 0) errs.currentKm = 'Km inválido';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const now = Date.now();
    const v: Vehicle = {
      id: vehicle?.id ?? generateId(),
      createdAt: vehicle?.createdAt ?? now,
      brand: form.brand.trim(),
      model: form.model.trim(),
      year: parseInt(form.year),
      plate: form.plate.trim().toUpperCase(),
      vin: form.vin.trim().toUpperCase() || undefined,
      currentKm: parseInt(form.currentKm),
      usage: form.usage,
      engine: vehicle?.engine,
      fuelType: vehicle?.fuelType,
      lastSyncAt: vehicle?.lastSyncAt,
      updatedAt: now,
    };

    dispatch({ type: isEditing ? 'UPDATE_VEHICLE' : 'ADD_VEHICLE', payload: v });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSaved?.();
  };

  const makeSuggestions = useMemo(() => {
    const q = form.brand.toLowerCase().trim();
    if (!q || !makes.length) return [];
    return makes.filter(m => m.name.toLowerCase().includes(q)).slice(0, 8);
  }, [makes, form.brand]);

  const modelSuggestions = useMemo(() => {
    const q = form.model.toLowerCase().trim();
    if (!q || !models.length) return [];
    return models.filter(m => m.name.toLowerCase().includes(q)).slice(0, 8);
  }, [models, form.model]);

  return (
    <Card>
      <Input
        label="Marca"
        value={form.brand}
        onChangeText={t => setForm({ ...form, brand: t })}
        placeholder="Toyota, Honda, Hyundai..."
        error={errors.brand}
        hint={connectivity.isInternetReachable ? 'Datos online disponibles' : 'Sin conexión — escribe manualmente'}
      />
      {makeSuggestions.length > 0 && (
        <View style={{ marginBottom: Spacing.md, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
          {makeSuggestions.map(m => (
            <SuggestionChip key={m.id} label={m.name} onPress={() => setForm({ ...form, brand: m.name })} />
          ))}
        </View>
      )}

      <Input
        label="Modelo"
        value={form.model}
        onChangeText={t => setForm({ ...form, model: t })}
        placeholder="Corolla, Civic, Hilux..."
        error={errors.model}
      />
      {modelSuggestions.length > 0 && (
        <View style={{ marginBottom: Spacing.md, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
          {modelSuggestions.map(m => (
            <SuggestionChip key={m.id} label={m.name} onPress={() => setForm({ ...form, model: m.name })} />
          ))}
        </View>
      )}

      <Row style={{ gap: Spacing.md }}>
        <Col>
          <Input
            label="Año"
            value={form.year}
            onChangeText={t => setForm({ ...form, year: t })}
            keyboardType="numeric"
            error={errors.year}
          />
        </Col>
        <Col>
          <Input
            label="Placa"
            value={form.plate}
            onChangeText={t => setForm({ ...form, plate: t.toUpperCase() })}
            placeholder="ABC-123"
            error={errors.plate}
          />
        </Col>
      </Row>

      <Input
        label="VIN (tarjeta de propiedad)"
        value={form.vin}
        onChangeText={t => setForm({ ...form, vin: t.toUpperCase() })}
        placeholder="17 caracteres (opcional)"
        maxLength={17}
        error={errors.vin}
        hint="Con el VIN detectamos el motor y ajustamos los intervalos automáticamente"
      />
      {form.vin.trim().length === 17 && (
        <SecondaryButton
          label={decoding ? 'Consultando...' : 'Leer VIN automáticamente'}
          icon="☁"
          loading={decoding}
          onPress={handleDecodeVin}
          style={{ marginBottom: Spacing.md }}
        />
      )}
      {decodedInfo && (
        <Card style={{ marginBottom: Spacing.md, backgroundColor: Colors.okSoft, borderColor: Colors.ok }}>
          <Text style={[Typography.captionBold, { color: Colors.ok }]}>{decodedInfo}</Text>
        </Card>
      )}

      <Input
        label="Km actuales"
        value={form.currentKm}
        onChangeText={t => setForm({ ...form, currentKm: t })}
        keyboardType="numeric"
        error={errors.currentKm}
        hint="El GPS сумará los kilómetros recorridos automáticamente"
      />

      <ChipSelect
        label="Tipo de uso"
        scrollable={false}
        options={[
          { value: 'normal', label: 'Particular' },
          { value: 'severe', label: 'Taxi / Delivery (trabajo)' },
        ]}
        value={form.usage}
        onChange={v => setForm({ ...form, usage: v })}
      />

      <Divider />

      <Row style={{ gap: Spacing.md, marginTop: Spacing.sm }}>
        <PrimaryButton
          label={isEditing ? 'Guardar' : 'Agregar vehículo'}
          icon="✓"
          onPress={handleSubmit}
          style={{ flex: 1 }}
        />
        {onCancel && <SecondaryButton label="Cancelar" onPress={onCancel} style={{ flex: 1 }} />}
      </Row>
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
