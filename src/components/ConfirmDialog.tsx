/** Diálogo de confirmación multiplataforma.
 *
 *  React Native Web NO implementa `Alert.alert`, por lo que en el navegador
 *  los botones "Eliminar" no respondían. Este diálogo usa `Modal`, que sí
 *  funciona igual en web y en nativo.
 */

import React, { useCallback, useRef, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { PrimaryButton, SecondaryButton, Row } from './UI';
import { Colors, Spacing, Typography } from '../theme/colors';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** el botón de confirmación se pinta en rojo */
  destructive?: boolean;
}

interface Pending {
  options: ConfirmOptions;
  resolve: (ok: boolean) => void;
}

export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>(resolve => {
      resolver.current = resolve;
      setPending({ options, resolve });
    });
  }, []);

  const close = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setPending(null);
  }, []);

  const dialog = (
    <Modal
      visible={!!pending}
      transparent
      animationType="fade"
      onRequestClose={() => close(false)}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.65)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: Spacing.lg,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 420,
            backgroundColor: Colors.surface,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: Colors.line,
            padding: Spacing.lg,
          }}
        >
          <Text style={[Typography.h4, { color: Colors.text }]}>{pending?.options.title}</Text>
          {pending?.options.message ? (
            <Text style={[Typography.body, { color: Colors.textMuted, marginTop: Spacing.sm }]}>
              {pending.options.message}
            </Text>
          ) : null}

          <Row style={{ gap: Spacing.sm, marginTop: Spacing.lg }}>
            <SecondaryButton
              label={pending?.options.cancelLabel ?? 'Cancelar'}
              onPress={() => close(false)}
              style={{ flex: 1 }}
            />
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label={pending?.options.confirmLabel ?? 'Confirmar'}
                onPress={() => close(true)}
                style={
                  pending?.options.destructive
                    ? { backgroundColor: Colors.danger, borderColor: Colors.danger }
                    : undefined
                }
              />
            </View>
          </Row>
        </View>
      </View>
    </Modal>
  );

  return { confirm, confirmDialog: dialog };
}
