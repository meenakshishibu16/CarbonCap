import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, radius, spacing, STATUS_COLORS, STATUS_LABELS } from '../theme';
import { CapsuleStatus } from '../types';

export function StatusBadge({ status }: { status: CapsuleStatus }) {
  const color = STATUS_COLORS[status] ?? colors.textMuted;
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text style={[styles.badgeText, { color }]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

export function Button({ label, onPress, loading, disabled, variant = 'primary', fullWidth }: {
  label: string; onPress: () => void; loading?: boolean;
  disabled?: boolean; variant?: 'primary' | 'outline' | 'danger'; fullWidth?: boolean;
}) {
  const bg = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.danger : 'transparent';
  const textColor = variant === 'primary' ? colors.primaryText : variant === 'danger' ? '#fff' : colors.primary;
  const border = variant === 'outline' ? colors.primary : 'transparent';
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled || loading}
      style={[styles.btn, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.4 : 1 }, fullWidth && { width: '100%' }]}
      activeOpacity={0.75}>
      {loading ? <ActivityIndicator color={textColor} size="small" /> :
        <Text style={[styles.btnText, { color: textColor }]}>{label}</Text>}
    </TouchableOpacity>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function StatRow({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, accent ? { color: accent } : {}]}>{value}</Text>
    </View>
  );
}

export function FillBar({ percent, height = 8 }: { percent: number; height?: number }) {
  const clamp = Math.min(100, Math.max(0, percent));
  const barColor = clamp < 60 ? colors.statusActive : clamp < 85 ? colors.statusFull : colors.danger;
  return (
    <View style={[styles.fillTrack, { height }]}>
      <View style={[styles.fillBar, { width: `${clamp}%` as any, backgroundColor: barColor, height }]} />
    </View>
  );
}

export function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

export function EmptyState({ message }: { message: string }) {
  return <View style={styles.emptyState}><Text style={styles.emptyText}>{message}</Text></View>;
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start', gap: 6 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
  btn: { borderRadius: radius.full, paddingVertical: 14, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, minWidth: 140 },
  btnText: { fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  statLabel: { color: colors.textSecondary, fontSize: 13 },
  statValue: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  fillTrack: { backgroundColor: colors.border, borderRadius: radius.full, overflow: 'hidden', width: '100%' },
  fillBar: { borderRadius: radius.full },
  sectionHeader: { color: colors.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: spacing.sm, marginTop: spacing.lg },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyText: { color: colors.textMuted, fontSize: 14 },
});
