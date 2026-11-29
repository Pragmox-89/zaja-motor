/** Ruta /vehiculo — alta o edición de vehículo con datos online */

import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';
import { VehicleForm } from '../components/VehicleForm';
import { AppTopBar } from '../components/AppTopBar';
import { SafeArea, Screen } from '../components/UI';

export default function VehicleFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicleId?: string }>();
  const { state } = useApp();

  const vehicle = params.vehicleId
    ? state.vehicles.find(v => v.id === params.vehicleId) ?? null
    : null;

  const [done, setDone] = useState(false);

  return (
    <SafeArea>
      <AppTopBar title={vehicle ? 'Editar vehículo' : 'Nuevo vehículo'} />
      <Screen>
        {!done && (
          <VehicleForm
            vehicle={vehicle}
            onSaved={() => {
              setDone(true);
              setTimeout(() => router.back(), 250);
            }}
            onCancel={() => router.back()}
          />
        )}
      </Screen>
    </SafeArea>
  );
}
