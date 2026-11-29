/** Ruta /repuesto — registrar o editar un repuesto (intervalo automático) */

import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';
import { PartForm } from '../components/PartForm';
import { AppTopBar } from '../components/AppTopBar';
import { SafeArea, Screen } from '../components/UI';

export default function PartFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ partId?: string }>();
  const { state, selectedVehicle } = useApp();

  const part = params.partId ? state.parts.find(p => p.id === params.partId) ?? null : null;
  const vehicle = part
    ? state.vehicles.find(v => v.id === part.vehicleId) ?? selectedVehicle
    : selectedVehicle;

  const [done, setDone] = useState(false);

  return (
    <SafeArea>
      <AppTopBar title={part ? 'Editar repuesto' : 'Registrar repuesto'} />
      <Screen>
        {!done && (
          <PartForm
            vehicle={vehicle}
            part={part}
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
