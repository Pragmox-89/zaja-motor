/** Componentes base de UI - Tema automotriz serio */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView, ActivityIndicator, Platform } from 'react-native';
import { Colors, Spacing, Radii, Typography, Shadows } from '../theme/colors';

export const SafeArea = ({ children, style }: { children: React.ReactNode; style?: any }) => (
  <View style={[styles.safe, style]}>{children}</View>
);

export const Screen = ({ children, style }: { children: React.ReactNode; style?: any }) => (
  <ScrollView contentContainerStyle={[styles.screen, style]} showsVerticalScrollIndicator={false}>
    {children}
  </ScrollView>
);

export const Section = ({ children, title, action, style }: { 
  children: React.ReactNode; 
  title?: string; 
  action?: React.ReactNode;
  style?: any;
}) => (
  <View style={[styles.section, style]}>
    {title && (
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {action}
      </View>
    )}
    {children}
  </View>
);

export const Card = ({ children, style, ...props }: { 
  children: React.ReactNode; 
  style?: any;
  [key: string]: any;
}) => (
  <View style={[styles.card, styles.cardBase, style]} {...props}>
    {children}
  </View>
);

export const PrimaryButton = ({
  label,
  onPress,
  disabled = false,
  loading = false,
  style,
  ...props
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: any;
  [key: string]: any;
}) => (
  <TouchableOpacity
    style={[styles.btnPrimary, disabled && styles.btnDisabled, style]}
    onPress={onPress}
    disabled={disabled || loading}
    activeOpacity={0.85}
    {...props}
  >
    {loading ? (
      <ActivityIndicator color={Colors.accentText} size="small" />
    ) : (
      <Text style={[Typography.button, { color: Colors.accentText }]}>{label}</Text>
    )}
  </TouchableOpacity>
);

export const SecondaryButton = ({
  label,
  onPress,
  disabled = false,
  style,
  ...props
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: any;
  [key: string]: any;
}) => (
  <TouchableOpacity
    style={[styles.btnSecondary, disabled && styles.btnDisabled, style]}
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.85}
    {...props}
  >
    <Text style={[Typography.button, { color: Colors.accent }]}>{label}</Text>
  </TouchableOpacity>
);

export const GhostButton = ({
  label,
  onPress,
  style,
  ...props
}: {
  label: string;
  onPress: () => void;
  style?: any;
  [key: string]: any;
}) => (
  <TouchableOpacity
    style={[styles.btnGhost, style]}
    onPress={onPress}
    activeOpacity={0.7}
    {...props}
  >
    <Text style={[Typography.caption, { color: Colors.accent }]}>{label}</Text>
  </TouchableOpacity>
);

export const Input = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  error,
  style,
  ...props
}: {
  label?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad' | 'email-address';
  error?: string;
  style?: any;
  [key: string]: any;
}) => (
  <View style={[styles.inputGroup, style]}>
    {label && <Text style={styles.inputLabel}>{label}</Text>}
    <TextInput
      style={[styles.input, error && styles.inputError, { color: Colors.text }]}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Colors.textDim}
      keyboardType={keyboardType}
      {...props}
    />
    {error && <Text style={styles.inputErrorText}>{error}</Text>}
  </View>
);

export const Pill = ({
  children,
  variant = 'default',
  style,
}: {
  children: React.ReactNode;
  variant?: 'default' | 'ok' | 'soon' | 'overdue';
  style?: any;
}) => {
  const colors = {
    default: { bg: Colors.line, text: Colors.textMuted, border: Colors.line },
    ok: { bg: Colors.okSoft, text: Colors.ok, border: Colors.ok },
    soon: { bg: Colors.warnSoft, text: Colors.warn, border: Colors.warn },
    overdue: { bg: Colors.dangerSoft, text: Colors.danger, border: Colors.danger },
  }[variant];
  return (
    <View style={[styles.pill, { backgroundColor: colors.bg, borderColor: colors.border }, style]}>
      <Text style={[Typography.caption, { color: colors.text }]}>{children}</Text>
    </View>
  );
};

export const ProgressBar = ({
  progress,
  style,
}: {
  progress: number; // 0-1
  style?: any;
}) => (
  <View style={[styles.progressTrack, style]}>
    <View
      style={[
        styles.progressFill,
        { width: `${Math.min(100, Math.max(0, progress * 100))}%`, backgroundColor: Colors.accent },
      ]}
    />
  </View>
);

export const Divider = ({ style }: { style?: any }) => (
  <View style={[styles.divider, style]} />
);

export const GearIcon = ({ 
  size = 20, 
  color = Colors.accent, 
  style, 
  onPress 
}: { size?: number; color?: string; style?: any; onPress?: () => void }) => {
  const content = <Text style={[styles.gearIcon, { fontSize: size, color }, style]}>⚙</Text>;
  return onPress ? (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>{content}</TouchableOpacity>
  ) : content;
};

export const VehicleBadge = ({ initials, style }: { initials: string; style?: any }) => (
  <View style={[styles.vehBadge, style]}>
    <Text style={styles.vehBadgeText}>{initials}</Text>
  </View>
);

export const TopBar = ({ title, action }: { title: string; action?: React.ReactNode }) => (
  <View style={styles.topBar}>
    <Text style={styles.topBarTitle}>{title}</Text>
    {action}
  </View>
);

export const BottomNavItem = ({
  icon,
  label,
  active,
  onPress,
}: {
  icon: string;
  label: string;
  active: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity style={styles.navItem} onPress={onPress} activeOpacity={0.8}>
    <Text style={[styles.navIcon, active && styles.navIconActive, { color: active ? Colors.accent : Colors.textMuted }]}>{icon}</Text>
    <Text style={[Typography.caption, active && styles.navLabelActive, { color: active ? Colors.accent : Colors.textMuted }]}>{label}</Text>
    {active && <View style={styles.navDot} />}
  </TouchableOpacity>
);

export const Row = ({ children, style, ...props }: { children: React.ReactNode; style?: any; [key: string]: any }) => (
  <View style={[styles.row, style]} {...props}>{children}</View>
);

export const Col = ({ children, style, flex = 1, ...props }: { children: React.ReactNode; style?: any; flex?: number; [key: string]: any }) => (
  <View style={[styles.col, { flex }, style]} {...props}>{children}</View>
);

// Re-export React Native primitives for convenience
export { View, TouchableOpacity, ScrollView, StyleSheet, Platform, ActivityIndicator } from 'react-native';

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  screen: { flex: 1, paddingHorizontal: Spacing.lg, paddingBottom: 100 },
  section: { marginBottom: Spacing.xl },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  sectionTitle: { ...Typography.h3, color: Colors.text },
  card: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line, borderRadius: Radii.md, padding: Spacing.lg, ...Shadows.card },
  cardBase: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line, borderRadius: Radii.md },
  btnPrimary: { backgroundColor: Colors.accent, borderRadius: Radii.sm, paddingVertical: Spacing.md, alignItems: 'center', minHeight: 48 },
  btnSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: Colors.accent, borderRadius: Radii.sm, paddingVertical: Spacing.md, alignItems: 'center', minHeight: 48 },
  btnGhost: { paddingVertical: Spacing.sm },
  btnDisabled: { opacity: 0.5 },
  inputGroup: { marginBottom: Spacing.md },
  inputLabel: { ...Typography.caption, color: Colors.textMuted, marginBottom: Spacing.xs },
  input: { backgroundColor: Colors.surface2, borderWidth: 1, borderColor: Colors.line, borderRadius: Radii.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, fontSize: 16 },
  inputError: { borderColor: Colors.danger },
  inputErrorText: { ...Typography.caption, color: Colors.danger, marginTop: Spacing.xs },
  pill: { borderWidth: 1, borderRadius: Radii.round, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  progressTrack: { height: 4, backgroundColor: Colors.line, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%' },
  divider: { height: 1, backgroundColor: Colors.line, marginVertical: Spacing.md },
  gearIcon: { fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif' },
  vehBadge: { width: 40, height: 40, borderRadius: Radii.round, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
  vehBadgeText: { ...Typography.h3, color: Colors.accentText, fontWeight: '700' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.line },
  topBarTitle: { ...Typography.h3, color: Colors.text },
  navItem: { flex: 1, alignItems: 'center', paddingVertical: Spacing.xs },
  navIcon: { fontSize: 20, marginBottom: 2 },
  navIconActive: {},
  navLabelActive: { fontWeight: '700' },
  navDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.accent, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flexDirection: 'column' },
});