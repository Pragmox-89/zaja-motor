/** Componentes base de UI — Tema automotriz serio (Inter bold + ámbar industrial) */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
  Animated,
  Easing,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radii, Typography, Shadows } from '../theme/colors';

const MONTH_NAMES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'set', 'oct', 'nov', 'dic',
];

// ============================================================================
// ESTRUCTURA
// ============================================================================

export const SafeArea = ({ children, style }: { children: React.ReactNode; style?: any }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.safe, { paddingTop: insets.top }, style]}>{children}</View>
  );
};

export const Screen = ({
  children,
  style,
  refreshing,
  onRefresh,
}: {
  children: React.ReactNode;
  style?: any;
  refreshing?: boolean;
  onRefresh?: () => void;
}) => {
  const insets = useSafeAreaInsets();
  return (
  <ScrollView
    contentContainerStyle={[
      styles.screen,
      { paddingBottom: 110 + Math.max(insets.bottom, 8) },
      style,
    ]}
    showsVerticalScrollIndicator={false}
    refreshControl={
      onRefresh ? (
        <RefreshControl
          refreshing={!!refreshing}
          onRefresh={onRefresh}
          tintColor={Colors.accent}
          colors={[Colors.accent]}
          progressBackgroundColor={Colors.surface}
        />
      ) : undefined
    }
  >
    {children}
  </ScrollView>
  );
};

export const Section = ({
  children,
  title,
  action,
  style,
}: {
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

export const Card = ({
  children,
  style,
  ...props
}: {
  children: React.ReactNode;
  style?: any;
  [key: string]: any;
}) => (
  <View style={[styles.card, style]} {...props}>
    {children}
  </View>
);

export const Divider = ({ style }: { style?: any }) => (
  <View style={[styles.divider, style]} />
);

export const Row = ({ children, style, ...props }: { children: React.ReactNode; style?: any; [key: string]: any }) => (
  <View style={[styles.row, style]} {...props}>{children}</View>
);

export const Col = ({ children, style, flex = 1, ...props }: { children: React.ReactNode; style?: any; flex?: number; [key: string]: any }) => (
  <View style={[styles.col, { flex }, style]} {...props}>{children}</View>
);

// ============================================================================
// BOTONES
// ============================================================================

export const PrimaryButton = ({
  label,
  onPress,
  disabled = false,
  loading = false,
  style,
  icon,
  ...props
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: any;
  icon?: string;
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
      <Text style={[Typography.button, { color: Colors.accentText }]}>
        {icon ? `${icon}  ` : ''}
        {label}
      </Text>
    )}
  </TouchableOpacity>
);

export const SecondaryButton = ({
  label,
  onPress,
  disabled = false,
  style,
  icon,
  ...props
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: any;
  icon?: string;
  [key: string]: any;
}) => (
  <TouchableOpacity
    style={[styles.btnSecondary, disabled && styles.btnDisabled, style]}
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.85}
    {...props}
  >
    <Text style={[Typography.button, { color: Colors.accent }]}>
      {icon ? `${icon}  ` : ''}
      {label}
    </Text>
  </TouchableOpacity>
);

export const DangerButton = ({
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
    style={[styles.btnDanger, disabled && styles.btnDisabled, style]}
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.85}
    {...props}
  >
    <Text style={[Typography.button, { color: Colors.danger }]}>{label}</Text>
  </TouchableOpacity>
);

export const GhostButton = ({
  label,
  onPress,
  style,
  icon,
  ...props
}: {
  label: string;
  onPress: () => void;
  style?: any;
  icon?: string;
  [key: string]: any;
}) => (
  <TouchableOpacity
    style={[styles.btnGhost, style]}
    onPress={onPress}
    activeOpacity={0.7}
    {...props}
  >
    <Text style={[Typography.captionBold, { color: Colors.accent }]}>
      {icon ? `${icon} ` : ''}
      {label}
    </Text>
  </TouchableOpacity>
);

// ============================================================================
// INPUTS
// ============================================================================

export const Input = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  error,
  hint,
  editable = true,
  style,
  ...props
}: {
  label?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad' | 'email-address' | 'phone-pad';
  error?: string;
  hint?: string;
  editable?: boolean;
  style?: any;
  [key: string]: any;
}) => (
  <View style={[styles.inputGroup, style]}>
    {label && <Text style={styles.inputLabel}>{label}</Text>}
    <TextInput
      style={[
        styles.input,
        error && styles.inputError,
        !editable && styles.inputDisabled,
        { color: Colors.text },
      ]}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Colors.textDim}
      keyboardType={keyboardType}
      editable={editable}
      autoCorrect={false}
      {...props}
    />
    {error ? (
      <Text style={styles.inputErrorText}>{error}</Text>
    ) : hint ? (
      <Text style={styles.inputHint}>{hint}</Text>
    ) : null}
  </View>
);

/** Selector por chips (evita modales y es más rápido de usar). */
export const ChipSelect = <T extends string>({
  label,
  options,
  value,
  onChange,
  style,
  scrollable = true,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T | null | undefined;
  onChange: (v: T) => void;
  style?: any;
  scrollable?: boolean;
}) => {
  const content = options.map(opt => {
    const active = opt.value === value;
    return (
      <TouchableOpacity
        key={opt.value}
        onPress={() => onChange(opt.value)}
        activeOpacity={0.75}
        style={[styles.chip, active && styles.chipActive]}
      >
        <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
      </TouchableOpacity>
    );
  });

  return (
    <View style={[styles.inputGroup, style]}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      {scrollable ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: Spacing.sm, paddingVertical: 2 }}
        >
          {content}
        </ScrollView>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>{content}</View>
      )}
    </View>
  );
};

/** Campo de fecha compacto con steppers (día / mes / año) — cross-platform. */
export const DateField = ({
  label,
  value,
  onChange,
  style,
}: {
  label?: string;
  value: number;
  onChange: (ts: number) => void;
  style?: any;
}) => {
  const d = new Date(value);

  const set = (y: number, m: number, day: number) => {
    const maxDay = new Date(y, m + 1, 0).getDate();
    const next = new Date(y, m, Math.min(day, maxDay), 12, 0);
    onChange(next.getTime());
  };

  const shift = (field: 'day' | 'month' | 'year', delta: number) => {
    if (field === 'day') set(d.getFullYear(), d.getMonth(), d.getDate() + delta);
    if (field === 'month') {
      const nd = new Date(d.getFullYear(), d.getMonth() + delta, 1);
      set(nd.getFullYear(), nd.getMonth(), d.getDate());
    }
    if (field === 'year') set(d.getFullYear() + delta, d.getMonth(), d.getDate());
  };

  const stepper = (caption: string, text: string, onMinus: () => void, onPlus: () => void) => (
    <View style={styles.stepper}>
      <TouchableOpacity onPress={onMinus} style={styles.stepBtn} activeOpacity={0.7} hitSlop={6}>
        <Text style={styles.stepBtnText}>−</Text>
      </TouchableOpacity>
      <View style={{ alignItems: 'center' }}>
        <Text style={styles.stepValue}>{text}</Text>
        <Text style={styles.stepCaption}>{caption}</Text>
      </View>
      <TouchableOpacity onPress={onPlus} style={styles.stepBtn} activeOpacity={0.7} hitSlop={6}>
        <Text style={styles.stepBtnText}>+</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.inputGroup, style]}>
      <View style={styles.dateHeader}>
        {label && <Text style={styles.inputLabel}>{label}</Text>}
        <Text onPress={() => onChange(Date.now())} suppressHighlighting style={styles.todayText}>
          HOY
        </Text>
      </View>
      <View style={styles.dateRow}>
        {stepper('DÍA', String(d.getDate()).padStart(2, '0'), () => shift('day', -1), () => shift('day', 1))}
        {stepper('MES', MONTH_NAMES[d.getMonth()].toUpperCase(), () => shift('month', -1), () => shift('month', 1))}
        {stepper('AÑO', String(d.getFullYear()), () => shift('year', -1), () => shift('year', 1))}
      </View>
    </View>
  );
};

// ============================================================================
// INDICADORES
// ============================================================================

export const Pill = ({
  children,
  variant = 'default',
  style,
}: {
  children: React.ReactNode;
  variant?: 'default' | 'ok' | 'soon' | 'overdue' | 'accent' | 'info';
  style?: any;
}) => {
  const colors = {
    default: { bg: Colors.line, text: Colors.textMuted, border: Colors.line },
    ok: { bg: Colors.okSoft, text: Colors.ok, border: Colors.ok },
    soon: { bg: Colors.warnSoft, text: Colors.warn, border: Colors.warn },
    overdue: { bg: Colors.dangerSoft, text: Colors.danger, border: Colors.danger },
    accent: { bg: Colors.accentSoft, text: Colors.accent, border: Colors.accent },
    info: { bg: Colors.infoSoft, text: Colors.info, border: Colors.info },
  }[variant];

  return (
    <View style={[styles.pill, { backgroundColor: colors.bg, borderColor: colors.border }, style]}>
      <Text style={[Typography.captionBold, { color: colors.text }]}>{children}</Text>
    </View>
  );
};

/** Barra de progreso animada. */
export const ProgressBar = ({
  progress,
  style,
  color,
  height = 6,
}: {
  progress: number;
  style?: any;
  color?: string;
  height?: number;
}) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: Math.min(1, Math.max(0, progress)),
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, anim]);

  const width = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.progressTrack, { height }, style]}>
      <Animated.View
        style={[styles.progressFill, { width, backgroundColor: color ?? Colors.accent }]}
      />
    </View>
  );
};

/** Engranaje girando — indicador de carga con personality. */
export const GearSpinner = ({ size = 28, color = Colors.accent }: { size?: number; color?: string }) => {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1600,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Animated.Text
      style={{ fontSize: size, color, transform: [{ rotate }] }}
      accessibilityLabel="Cargando"
    >
      ⚙
    </Animated.Text>
  );
};

/** Tarjeta de métrica (kilometraje, pendientes, etc.). */
export const StatTile = ({
  label,
  value,
  unit,
  color = Colors.text,
  icon,
  style,
}: {
  label: string;
  value: string;
  unit?: string;
  color?: string;
  icon?: string;
  style?: any;
}) => (
  <View style={[styles.statTile, style]}>
    {icon && <Text style={styles.statIcon}>{icon}</Text>}
    <Text style={[Typography.captionBold, { color: Colors.textMuted, letterSpacing: 0.8 }]}>
      {label.toUpperCase()}
    </Text>
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
      <Text style={[Typography.metricSmall, { color }]}>{value}</Text>
      {unit && <Text style={[Typography.captionBold, { color: Colors.textMuted, marginLeft: 3 }]}>{unit}</Text>}
    </View>
  </View>
);

/** Estado vacío con icono. */
export const EmptyState = ({
  title,
  message,
  icon = '⚙',
  action,
}: {
  title: string;
  message?: string;
  icon?: string;
  action?: React.ReactNode;
}) => (
  <Card style={styles.emptyState}>
    <Text style={styles.emptyIcon}>{icon}</Text>
    <Text style={[Typography.h3, styles.emptyTitle]}>{title}</Text>
    {message && <Text style={[Typography.body, styles.emptyMessage]}>{message}</Text>}
    {action && <View style={{ marginTop: Spacing.lg, width: '100%' }}>{action}</View>}
  </Card>
);

// ============================================================================
// ICONOS / BADGES
// ============================================================================

export const GearIcon = ({
  size = 20,
  color = Colors.accent,
  style,
  onPress,
}: {
  size?: number;
  color?: string;
  style?: any;
  onPress?: () => void;
}) => {
  const content = <Text style={[styles.gearIcon, { fontSize: size, color }, style]}>⚙</Text>;
  return onPress ? (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} hitSlop={8}>
      {content}
    </TouchableOpacity>
  ) : (
    content
  );
};

export const VehicleBadge = ({ initials, style, size = 44 }: { initials: string; style?: any; size?: number }) => (
  <View style={[styles.vehBadge, { width: size, height: size, borderRadius: size / 2 }, style]}>
    <Text style={[styles.vehBadgeText, { fontSize: size * 0.36 }]}>{initials}</Text>
  </View>
);

/** Indicador de conexión a internet. */
export const ConnectionBadge = ({
  online,
  label,
  style,
}: {
  online: boolean;
  label: string;
  style?: any;
}) => (
  <View style={[styles.connBadge, online ? styles.connOnline : styles.connOffline, style]}>
    <View style={[styles.connDot, { backgroundColor: online ? Colors.ok : Colors.danger }]} />
    <Text style={[Typography.captionBold, { color: online ? Colors.ok : Colors.danger }]}>
      {online ? label : 'Sin internet'}
    </Text>
  </View>
);

export const TopBar = ({
  title,
  subtitle,
  action,
  logo,
  slogan,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  /** Elemento a la izquierda del título (logo de la app) */
  logo?: React.ReactNode;
  /** Texto pequeño bajo el título */
  slogan?: string;
}) => (
  <View style={styles.topBar}>
    <View style={{ flex: 1 }}>
      <Row style={{ alignItems: 'center', gap: Spacing.sm }}>
        {logo}
        <Text style={styles.topBarTitle}>{title}</Text>
      </Row>
      {slogan && <Text style={styles.topBarSlogan}>{slogan}</Text>}
      {subtitle && <Text style={styles.topBarSubtitle}>{subtitle}</Text>}
    </View>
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
    <Text style={[styles.navIcon, { color: active ? Colors.accent : Colors.textMuted }]}>{icon}</Text>
    <Text style={[Typography.captionBold, { color: active ? Colors.accent : Colors.textMuted }]}>{label}</Text>
    {active && <View style={styles.navDot} />}
  </TouchableOpacity>
);

// Re-export de primitivas
export { View, TouchableOpacity, ScrollView, StyleSheet, Platform, ActivityIndicator, Animated };

// ============================================================================
// ESTILOS
// ============================================================================

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  screen: { flexGrow: 1, paddingHorizontal: Spacing.lg, paddingBottom: 110 },

  section: { marginBottom: Spacing.xl },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  sectionTitle: { ...Typography.h3, color: Colors.text },

  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radii.md,
    padding: Spacing.lg,
    ...Shadows.card,
  },

  divider: { height: 1, backgroundColor: Colors.line, marginVertical: Spacing.md },

  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flexDirection: 'column' },

  btnPrimary: {
    backgroundColor: Colors.accent,
    borderRadius: Radii.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    ...Shadows.glow,
  },
  btnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.accent,
    borderRadius: Radii.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  btnDanger: {
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: Radii.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  btnGhost: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.xs },
  btnDisabled: { opacity: 0.45 },

  inputGroup: { marginBottom: Spacing.md },
  inputLabel: {
    ...Typography.captionBold,
    color: Colors.textMuted,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  input: {
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontFamily: Typography.body.fontFamily,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    minHeight: 50,
  },
  inputDisabled: { backgroundColor: Colors.surface3, borderColor: Colors.lineStrong, opacity: 0.85 },
  inputError: { borderColor: Colors.danger, borderWidth: 1.5 },
  inputErrorText: { ...Typography.captionBold, color: Colors.danger, marginTop: Spacing.xs },
  inputHint: { ...Typography.caption, color: Colors.textDim, marginTop: Spacing.xs },

  chip: {
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radii.round,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  chipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { ...Typography.captionBold, color: Colors.textMuted },
  chipTextActive: { color: Colors.accentText },

  dateRow: { flexDirection: 'row', gap: Spacing.sm },
  dateHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xs },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  stepBtn: {
    width: 26,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.sm,
    backgroundColor: Colors.surface3,
  },
  stepBtnText: { fontSize: 18, fontWeight: '800', color: Colors.accent, lineHeight: 22 },
  stepValue: { ...Typography.h4, color: Colors.text, fontVariant: ['tabular-nums'] },
  stepCaption: {
    ...Typography.captionBold,
    fontSize: 8.5,
    color: Colors.textDim,
    letterSpacing: 1,
    marginTop: 1,
  },
  todayText: { ...Typography.captionBold, color: Colors.accent, letterSpacing: 1 },

  pill: {
    borderWidth: 1,
    borderRadius: Radii.round,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },

  progressTrack: { backgroundColor: Colors.line, borderRadius: 4, overflow: 'hidden', width: '100%' },
  progressFill: { height: '100%', borderRadius: 4 },

  statTile: {
    flex: 1,
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: 2,
  },
  statIcon: { fontSize: 16, marginBottom: 2 },

  emptyState: { alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 44, color: Colors.textDim },
  emptyTitle: { color: Colors.text, marginTop: Spacing.md, textAlign: 'center' },
  emptyMessage: { color: Colors.textMuted, marginTop: Spacing.xs, textAlign: 'center', lineHeight: 21 },

  gearIcon: { fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif' },

  vehBadge: {
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehBadgeText: {
    fontFamily: Typography.h3.fontFamily,
    color: Colors.accentText,
    fontWeight: '800',
  },

  connBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radii.round,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  connOnline: { backgroundColor: Colors.okSoft, borderColor: Colors.ok },
  connOffline: { backgroundColor: Colors.dangerSoft, borderColor: Colors.danger },
  connDot: { width: 7, height: 7, borderRadius: 4 },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    backgroundColor: Colors.bg,
  },
  topBarTitle: { ...Typography.h2, color: Colors.text },
  topBarSubtitle: { ...Typography.caption, color: Colors.textMuted, marginTop: 1 },
  topBarSlogan: {
    ...Typography.caption,
    color: Colors.textDim,
    marginTop: 2,
    letterSpacing: 0.3,
  },

  navItem: { flex: 1, alignItems: 'center', paddingVertical: Spacing.xs },
  navIcon: { fontSize: 20, marginBottom: 2 },
  navDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.accent, marginTop: 2 },
});
