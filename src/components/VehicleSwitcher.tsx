/** Selector de vehículo activo (chips) */

import React from 'react';
import { Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useApp } from '../context/AppContext';
import { Colors, Spacing, Radii, Typography } from '../theme/colors';

export function VehicleSwitcher() {
  const { state, dispatch } = useApp();
  const { vehicles, selectedVehicleId } = state;

  if (vehicles.length <= 1) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={{ marginBottom: Spacing.lg }}
    >
      {vehicles.map(v => {
        const active = v.id === selectedVehicleId;
        return (
          <TouchableOpacity
            key={v.id}
            activeOpacity={0.75}
            onPress={() => dispatch({ type: 'SET_SELECTED_VEHICLE', payload: v.id })}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {v.brand} {v.model}
            </Text>
            <Text style={[styles.chipPlate, active && styles.chipPlateActive]}>{v.plate}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.sm, paddingVertical: 2 },
  chip: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radii.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    minWidth: 120,
  },
  chipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { ...Typography.bodyBold, color: Colors.text },
  chipTextActive: { color: Colors.accentText },
  chipPlate: { ...Typography.captionBold, color: Colors.textMuted, marginTop: 1 },
  chipPlateActive: { color: Colors.accentText, opacity: 0.8 },
});
