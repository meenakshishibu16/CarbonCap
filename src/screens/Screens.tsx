import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, RefreshControl } from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, STATUS_COLORS, STATUS_LABELS } from '../theme';
import { getCapsule, getCapsuleLogs, getUserCapsules, subscribeToCapsule, updateCapsuleStatus, incrementCapsuleCycles, logEvent } from '../services/db';
import { unlockCapsule, unlockNearest } from '../services/unlock';
import { logout } from '../services/auth';
import { estimateCO2 } from '../services/nfc';
import { useAuth } from '../hooks/useAuth';
import { Capsule, CapsuleLog, CapsuleStatus, LogEventType } from '../types';
import { Card, StatusBadge, Button, StatRow, FillBar, SectionHeader, EmptyState } from '../components/UI';
import { format, formatDistanceToNow } from 'date-fns';

// ─── SCAN RESULT ──────────────────────────────────────────────────────────

export function ScanResultScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { capsuleId } = route.params;
  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [gpsUnlocking, setGpsUnlocking] = useState(false);

  useEffect(() => { getCapsule(capsuleId).then(setCapsule); }, [capsuleId]);

  async function handleUnlock() {
    setUnlocking(true);
    const result = await unlockCapsule(capsuleId);
    setUnlocking(false);
    if (result.success) Alert.alert('Unlocked', 'Capsule unlocked for 3 seconds.');
    else Alert.alert('Cannot unlock', result.reason);
  }

  async function handleGpsUnlock() {
    setGpsUnlocking(true);
    const result = await unlockNearest();
    setGpsUnlocking(false);
    if (result.success) Alert.alert('Unlocked', 'Capsule unlocked via GPS.');
    else Alert.alert('Cannot unlock', result.reason);
  }

  if (!capsule) return <View style={ss.centered}><Text style={ss.loadText}>Loading…</Text></View>;

  const { absorbed, fillPercent, hoursActive } = estimateCO2(capsule);
  const canUnlock = ['active', 'full'].includes(capsule.status);
  const needsRegen = capsule.status === 'full';

  return (
    <ScrollView style={ss.root} contentContainerStyle={ss.content}>
      <View style={ss.topRow}>
        <View>
          <Text style={ss.capsuleName}>{capsule.nickname ?? capsule.id}</Text>
          <Text style={ss.capsuleIdSmall}>ID: {capsule.id}</Text>
        </View>
        <StatusBadge status={capsule.status} />
      </View>
      <Card style={ss.fillCard}>
        <View style={ss.fillTop}>
          <Text style={ss.fillLabel}>CO₂ load</Text>
          <Text style={ss.fillPercent}>{fillPercent}%</Text>
        </View>
        <FillBar percent={fillPercent} height={12} />
        <Text style={ss.fillDetail}>{absorbed.toFixed(0)} g / {capsule.co2Capacity} g capacity</Text>
      </Card>
      <SectionHeader title="Capsule info" />
      <Card>
        <StatRow label="Status" value={STATUS_LABELS[capsule.status]} />
        <StatRow label="Cycles completed" value={String(capsule.cycles)} accent={colors.primary} />
        <StatRow label="Hours active (est.)" value={`${hoursActive} h`} />
        <StatRow label="Last regeneration" value={capsule.lastRegenAt ? format(capsule.lastRegenAt, 'dd MMM yyyy') : 'Never'} />
      </Card>
      {needsRegen && (
        <View style={ss.warnBanner}>
          <Ionicons name="warning" size={16} color={colors.warn} />
          <Text style={ss.warnText}>Capsule is full — submit for regeneration.</Text>
        </View>
      )}
      <SectionHeader title="Actions" />
      <View style={ss.actions}>
        {canUnlock && <Button label="Unlock capsule" onPress={handleUnlock} loading={unlocking} fullWidth />}
        <Button label="Unlock nearest (GPS)" onPress={handleGpsUnlock} loading={gpsUnlocking} variant="outline" fullWidth />
        {needsRegen && <Button label="Submit for regeneration" onPress={() => navigation.navigate('RegenWorkflow', { capsuleId })} variant="outline" fullWidth />}
        <Button label="View full history" onPress={() => navigation.navigate('History', { capsuleId })} variant="outline" fullWidth />
      </View>
    </ScrollView>
  );
}

const ss = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 80 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  loadText: { color: colors.textSecondary },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg },
  capsuleName: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, maxWidth: 200 },
  capsuleIdSmall: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  fillCard: { gap: spacing.sm, marginBottom: spacing.md, borderColor: colors.primaryDim },
  fillTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fillLabel: { color: colors.textSecondary, fontSize: 13 },
  fillPercent: { fontSize: 22, fontWeight: '800', color: colors.primary },
  fillDetail: { color: colors.textMuted, fontSize: 12 },
  warnBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.bgElevated, borderRadius: 10, padding: spacing.md, borderLeftWidth: 3, borderLeftColor: colors.warn, marginTop: spacing.md },
  warnText: { color: colors.warn, fontSize: 13, flex: 1 },
  actions: { gap: spacing.sm, marginTop: 4 },
});

// ─── CAPSULE DETAIL ───────────────────────────────────────────────────────

export function CapsuleDetailScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { capsuleId } = route.params;
  const [capsule, setCapsule] = useState<Capsule | null>(null);

  useEffect(() => {
    return subscribeToCapsule(capsuleId, setCapsule);
  }, [capsuleId]);

  if (!capsule) return <View style={cd.loading}><Text style={cd.loadText}>Loading…</Text></View>;

  const { absorbed, fillPercent, hoursActive } = estimateCO2(capsule);
  const statusColor = STATUS_COLORS[capsule.status];

  return (
    <ScrollView style={cd.root} contentContainerStyle={cd.content}>
      <View style={cd.header}>
        <Text style={cd.name}>{capsule.nickname ?? capsule.id}</Text>
        <StatusBadge status={capsule.status} />
      </View>
      <Card style={[cd.heroCard, { borderColor: statusColor }]}>
        <Text style={cd.heroLabel}>CO₂ captured (est.)</Text>
        <Text style={[cd.heroValue, { color: statusColor }]}>{absorbed.toFixed(0)}<Text style={cd.heroUnit}> g</Text></Text>
        <FillBar percent={fillPercent} height={6} />
        <Text style={cd.heroSub}>{fillPercent}% of {capsule.co2Capacity} g capacity</Text>
      </Card>
      <SectionHeader title="Live stats" />
      <Card>
        <StatRow label="Total cycles" value={String(capsule.cycles)} accent={colors.primary} />
        <StatRow label="Est. lifetime CO₂" value={`${(capsule.cycles * capsule.co2Capacity * 0.9).toFixed(0)} g`} accent={colors.primary} />
        <StatRow label="Active hours (this cycle)" value={`${hoursActive} h`} />
        <StatRow label="Last regeneration" value={capsule.lastRegenAt ? formatDistanceToNow(capsule.lastRegenAt, { addSuffix: true }) : 'Never'} />
        <StatRow label="Registered" value={format(capsule.createdAt, 'dd MMM yyyy')} />
      </Card>
      <SectionHeader title="Actions" />
      <View style={cd.actions}>
        {capsule.status === 'full' && <Button label="Submit for regeneration" onPress={() => navigation.navigate('RegenWorkflow', { capsuleId })} fullWidth />}
        <Button label="View history & logs" onPress={() => navigation.navigate('History', { capsuleId })} variant="outline" fullWidth />
      </View>
    </ScrollView>
  );
}

const cd = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 80 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  loadText: { color: colors.textSecondary },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  name: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, maxWidth: '65%' },
  heroCard: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm, borderWidth: 1.5 },
  heroLabel: { color: colors.textSecondary, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' },
  heroValue: { fontSize: 56, fontWeight: '800', letterSpacing: -1 },
  heroUnit: { fontSize: 24, fontWeight: '400' },
  heroSub: { color: colors.textMuted, fontSize: 12 },
  actions: { gap: spacing.sm },
});

// ─── REGEN WORKFLOW ───────────────────────────────────────────────────────

const STEPS = [
  { key: 'submit', label: 'Submit for regeneration', icon: 'arrow-up-circle', desc: 'Confirm sending this capsule to a regeneration hub.', targetStatus: 'in_transit' as CapsuleStatus, action: 'Confirm & send' },
  { key: 'transit', label: 'In transit', icon: 'car', desc: 'Capsule is on its way. Drop it off at the hub.', targetStatus: 'regenerating' as CapsuleStatus, action: 'Mark as arrived at hub' },
  { key: 'regen', label: 'Regenerating', icon: 'refresh-circle', desc: 'Hub is processing the capsule — CO₂ is being released and sorbent restored.', targetStatus: 'active' as CapsuleStatus, action: 'Mark regeneration complete' },
  { key: 'done', label: 'Ready', icon: 'checkmark-circle', desc: 'Capsule is regenerated and ready for another cycle.', targetStatus: null, action: null },
];

export function RegenWorkflowScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { capsuleId } = route.params;
  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getCapsule(capsuleId).then(c => {
      setCapsule(c);
      if (c?.status === 'in_transit') setCurrentStep(1);
      else if (c?.status === 'regenerating') setCurrentStep(2);
    });
  }, [capsuleId]);

  async function advance() {
    const step = STEPS[currentStep];
    if (!step.targetStatus || !user) return;
    setLoading(true);
    try {
      const prev = capsule?.status;
      if (step.targetStatus === 'active') {
        await incrementCapsuleCycles(capsuleId);
        await logEvent({ capsuleId, userId: user.uid, eventType: 'regen_complete', previousStatus: prev, newStatus: 'active' });
      } else {
        await updateCapsuleStatus(capsuleId, step.targetStatus);
        await logEvent({ capsuleId, userId: user.uid, eventType: currentStep === 0 ? 'submit_regen' : 'regen_start', previousStatus: prev, newStatus: step.targetStatus });
      }
      setCapsule(await getCapsule(capsuleId));
      setCurrentStep(p => p + 1);
    } catch (e: any) { Alert.alert('Error', e.message); }
    finally { setLoading(false); }
  }

  if (!capsule) return <View style={rw.centered}><Text style={rw.loadText}>Loading…</Text></View>;
  const isDone = currentStep >= STEPS.length - 1;

  return (
    <ScrollView style={rw.root} contentContainerStyle={rw.content}>
      <Text style={rw.title}>Regeneration</Text>
      <Text style={rw.sub}>{capsule.nickname ?? capsule.id}</Text>
      <View style={rw.stepper}>
        {STEPS.map((step, index) => {
          const done = index < currentStep;
          const active = index === currentStep;
          const iconColor = done ? colors.statusActive : active ? colors.primary : colors.textMuted;
          return (
            <View key={step.key}>
              {index > 0 && <View style={[rw.connector, { backgroundColor: index <= currentStep ? colors.primary : colors.border }]} />}
              <View style={[rw.step, active && rw.stepActive]}>
                <Ionicons name={step.icon as any} size={28} color={iconColor} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[rw.stepLabel, { color: active ? colors.primary : done ? colors.statusActive : colors.textSecondary }]}>{step.label}</Text>
                  {active && <Text style={rw.stepDesc}>{step.desc}</Text>}
                </View>
                {done && <Ionicons name="checkmark" size={18} color={colors.statusActive} />}
              </View>
            </View>
          );
        })}
      </View>
      {!isDone ? (
        <Card style={rw.actionCard}>
          <StatusBadge status={capsule.status} />
          <Text style={rw.actionDesc}>{STEPS[currentStep].desc}</Text>
          <Button label={STEPS[currentStep].action!} onPress={advance} loading={loading} fullWidth />
        </Card>
      ) : (
        <Card style={[rw.actionCard, { borderColor: colors.statusActive }]}>
          <Ionicons name="checkmark-circle" size={40} color={colors.statusActive} />
          <Text style={rw.doneTitle}>Regeneration complete!</Text>
          <Text style={rw.doneDesc}>Cycle #{capsule.cycles} recorded. Capsule is active.</Text>
          <Button label="Back to capsule" onPress={() => navigation.navigate('CapsuleDetail', { capsuleId })} fullWidth />
        </Card>
      )}
    </ScrollView>
  );
}

const rw = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 80 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  loadText: { color: colors.textSecondary },
  title: { fontSize: 24, fontWeight: '800', color: colors.textPrimary },
  sub: { color: colors.textSecondary, fontSize: 13, marginBottom: spacing.xl },
  stepper: { marginBottom: spacing.lg },
  connector: { width: 2, height: 20, marginLeft: 14, marginVertical: 2 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  stepActive: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.borderLight },
  stepLabel: { fontSize: 14, fontWeight: '600' },
  stepDesc: { fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
  actionCard: { gap: spacing.md, alignItems: 'center', paddingVertical: spacing.xl },
  actionDesc: { color: colors.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  doneTitle: { fontSize: 20, fontWeight: '700', color: colors.statusActive },
  doneDesc: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});

// ─── HISTORY ──────────────────────────────────────────────────────────────

const EVENT_ICONS: Record<LogEventType, string> = { scan: 'scan', unlock: 'lock-open', submit_regen: 'arrow-up-circle', regen_start: 'refresh-circle', regen_complete: 'checkmark-circle', status_change: 'swap-horizontal' };
const EVENT_COLORS: Record<LogEventType, string> = { scan: colors.info, unlock: colors.primary, submit_regen: colors.statusFull, regen_start: colors.statusRegen, regen_complete: colors.statusActive, status_change: colors.textSecondary };
const EVENT_LABELS: Record<LogEventType, string> = { scan: 'Scanned', unlock: 'Unlocked', submit_regen: 'Submitted for regeneration', regen_start: 'Regeneration started', regen_complete: 'Regeneration complete', status_change: 'Status changed' };

export function HistoryScreen() {
  const route = useRoute<any>();
  const { capsuleId } = route.params;
  const [logs, setLogs] = useState<CapsuleLog[]>([]);
  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    const [l, c] = await Promise.all([getCapsuleLogs(capsuleId), getCapsule(capsuleId)]);
    setLogs(l); setCapsule(c);
  }

  useEffect(() => { load(); }, [capsuleId]);

  return (
    <ScrollView style={hs.root} contentContainerStyle={hs.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}>
      <Text style={hs.title}>History</Text>
      <Text style={hs.sub}>{capsule?.nickname ?? capsuleId}</Text>
      <SectionHeader title="Lifetime stats" />
      <Card>
        <StatRow label="Total cycles" value={String(capsule?.cycles ?? 0)} accent={colors.primary} />
        <StatRow label="Est. total CO₂" value={`${((capsule?.cycles ?? 0) * (capsule?.co2Capacity ?? 0) * 0.9).toFixed(0)} g`} accent={colors.primary} />
        <StatRow label="Total scans" value={String(logs.filter(l => l.eventType === 'scan').length)} />
        <StatRow label="Regenerations" value={String(logs.filter(l => l.eventType === 'regen_complete').length)} />
      </Card>
      <SectionHeader title="Event log" />
      {logs.length === 0 ? <EmptyState message="No events yet." /> : (
        <View>
          {logs.map((log, i) => {
            const color = EVENT_COLORS[log.eventType] ?? colors.textMuted;
            return (
              <View key={log.id} style={hs.logRow}>
                <View style={hs.timelineLeft}>
                  <View style={[hs.dot, { backgroundColor: color }]} />
                  {i < logs.length - 1 && <View style={hs.line} />}
                </View>
                <View style={hs.logContent}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name={EVENT_ICONS[log.eventType] as any} size={14} color={color} />
                    <Text style={[hs.logEvent, { color }]}>{EVENT_LABELS[log.eventType]}</Text>
                  </View>
                  {log.note && <Text style={hs.logNote}>{log.note}</Text>}
                  {log.previousStatus && log.newStatus && <Text style={hs.logNote}>{log.previousStatus} → {log.newStatus}</Text>}
                  <Text style={hs.logTime}>{formatDistanceToNow(log.timestamp, { addSuffix: true })} · {format(log.timestamp, 'dd MMM, HH:mm')}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const hs = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 80 },
  title: { fontSize: 24, fontWeight: '800', color: colors.textPrimary },
  sub: { color: colors.textSecondary, fontSize: 13, marginBottom: spacing.md },
  logRow: { flexDirection: 'row', marginBottom: 0 },
  timelineLeft: { alignItems: 'center', width: 24, marginRight: spacing.md },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  line: { width: 2, flex: 1, backgroundColor: colors.border, marginTop: 4 },
  logContent: { flex: 1, paddingBottom: spacing.lg, gap: 3 },
  logEvent: { fontSize: 13, fontWeight: '600' },
  logNote: { color: colors.textMuted, fontSize: 12 },
  logTime: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
});

// ─── DASHBOARD ────────────────────────────────────────────────────────────

const STATUS_ORDER: CapsuleStatus[] = ['full', 'in_transit', 'regenerating', 'active', 'inactive'];

export function DashboardScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const data = await getUserCapsules(user.uid);
    data.sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
    setCapsules(data);
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const totalCO2 = capsules.reduce((s, c) => s + c.co2Absorbed, 0);
  const totalCycles = capsules.reduce((s, c) => s + c.cycles, 0);
  const lifetimeCO2 = capsules.reduce((s, c) => s + c.cycles * c.co2Capacity * 0.9, 0);
  const needsAction = capsules.filter(c => c.status === 'full').length;

  return (
    <ScrollView style={ds.root} contentContainerStyle={ds.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}>
      <Text style={ds.title}>Dashboard</Text>
      {needsAction > 0 && (
        <View style={ds.banner}>
          <Ionicons name="warning" size={16} color={colors.warn} />
          <Text style={ds.bannerText}>{needsAction} capsule{needsAction > 1 ? 's need' : ' needs'} regeneration</Text>
        </View>
      )}
      <View style={ds.statGrid}>
        {[
          { label: 'Current CO₂', value: `${totalCO2.toFixed(0)} g`, accent: colors.primary },
          { label: 'Lifetime CO₂', value: `${(lifetimeCO2 / 1000).toFixed(2)} kg`, accent: colors.info },
          { label: 'Total cycles', value: String(totalCycles), accent: colors.statusRegen },
          { label: 'Capsules', value: String(capsules.length), accent: colors.textSecondary },
        ].map(({ label, value, accent }) => (
          <View key={label} style={ds.statTile}>
            <Text style={[ds.statValue, { color: accent }]}>{value}</Text>
            <Text style={ds.statLabel}>{label}</Text>
          </View>
        ))}
      </View>
      {STATUS_ORDER.map(status => {
        const group = capsules.filter(c => c.status === status);
        if (!group.length) return null;
        return (
          <View key={status}>
            <SectionHeader title={`${STATUS_LABELS[status]} (${group.length})`} />
            {group.map(cap => (
              <TouchableOpacity key={cap.id} onPress={() => navigation.navigate('CapsuleDetail', { capsuleId: cap.id })} activeOpacity={0.8}>
                <Card style={[ds.capCard, { borderLeftColor: STATUS_COLORS[status], borderLeftWidth: 3 }]}>
                  <View style={ds.capRow}>
                    <View>
                      <Text style={ds.capName}>{cap.nickname ?? cap.id.slice(0, 12)}</Text>
                      <Text style={ds.capMeta}>{estimateCO2(cap).fillPercent}% full · {cap.cycles} cycles</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                  </View>
                  <FillBar percent={estimateCO2(cap).fillPercent} height={4} />
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        );
      })}
      {capsules.length === 0 && <EmptyState message="No capsules — scan one to get started." />}
    </ScrollView>
  );
}

const ds = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 80 },
  title: { fontSize: 24, fontWeight: '800', color: colors.textPrimary, marginBottom: spacing.md },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.bgElevated, borderRadius: 10, padding: spacing.md, borderLeftWidth: 3, borderLeftColor: colors.warn, marginBottom: spacing.md },
  bannerText: { color: colors.warn, fontSize: 13 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  statTile: { flex: 1, minWidth: '45%', backgroundColor: colors.bgCard, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: 4 },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, color: colors.textMuted, letterSpacing: 0.5 },
  capCard: { marginBottom: spacing.sm, gap: 8 },
  capRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  capName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  capMeta: { fontSize: 12, color: colors.textSecondary },
});

// ─── PROFILE ──────────────────────────────────────────────────────────────

export function ProfileScreen() {
  const { user } = useAuth();
  const [capsules, setCapsules] = useState<Capsule[]>([]);

  useFocusEffect(useCallback(() => {
    if (user) getUserCapsules(user.uid).then(setCapsules);
  }, [user]));

  function confirmLogout() {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: logout },
    ]);
  }

  const totalCycles = capsules.reduce((s, c) => s + c.cycles, 0);
  const lifetimeCO2 = capsules.reduce((s, c) => s + c.cycles * c.co2Capacity * 0.9, 0);

  return (
    <ScrollView style={ps.root} contentContainerStyle={ps.content}>
      <View style={ps.avatarRow}>
        <View style={ps.avatar}>
          <Text style={ps.avatarText}>{user?.displayName?.charAt(0).toUpperCase() ?? '?'}</Text>
        </View>
        <View>
          <Text style={ps.displayName}>{user?.displayName}</Text>
          <Text style={ps.email}>{user?.email}</Text>
        </View>
      </View>
      <SectionHeader title="Account stats" />
      <Card>
        <StatRow label="Capsules assigned" value={String(capsules.length)} />
        <StatRow label="Total cycles" value={String(totalCycles)} accent={colors.primary} />
        <StatRow label="Estimated lifetime CO₂" value={`${(lifetimeCO2 / 1000).toFixed(2)} kg`} accent={colors.primary} />
      </Card>
      <SectionHeader title="Capsules" />
      {capsules.length === 0 ? <Text style={ps.empty}>No capsules assigned yet.</Text> : capsules.map(cap => (
        <Card key={cap.id} style={ps.capCard}>
          <View style={ps.capRow}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text style={ps.capName}>{cap.nickname ?? cap.id.slice(0, 14)}</Text>
              <Text style={ps.capId}>ID: {cap.id}</Text>
            </View>
            <StatusBadge status={cap.status} />
          </View>
          <Text style={ps.capCycles}>{cap.cycles} cycles · {cap.co2Capacity} g capacity</Text>
        </Card>
      ))}
      <View style={ps.signOutWrap}>
        <Button label="Sign out" onPress={confirmLogout} variant="danger" fullWidth />
      </View>
    </ScrollView>
  );
}

const ps = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 100 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primaryDim, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.primary },
  avatarText: { fontSize: 24, fontWeight: '800', color: colors.primary },
  displayName: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  email: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  capCard: { marginBottom: spacing.sm, gap: 4 },
  capRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  capName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  capId: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  capCycles: { fontSize: 12, color: colors.textSecondary },
  empty: { color: colors.textMuted, fontSize: 13, paddingVertical: spacing.md },
  signOutWrap: { marginTop: spacing.xl },
});
