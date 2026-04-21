// ─── HOME SCREEN ──────────────────────────────────────────────────────────
import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Alert } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../theme';
import { useAuth } from '../hooks/useAuth';
import { getUserCapsules, seedDemoCapsule } from '../services/db';
import { Capsule } from '../types';
import { Card, StatusBadge, FillBar, SectionHeader, EmptyState, Button } from '../components/UI';
import { estimateCO2 } from '../services/nfc';

export function HomeScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setCapsules(await getUserCapsules(user.uid));
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() { setRefreshing(true); await load(); setRefreshing(false); }

  async function addDemo() {
    if (!user) return;
    Alert.alert('Add demo capsule', 'Creates a test capsule in Firestore.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Add', onPress: async () => { await seedDemoCapsule(user.uid); load(); } },
    ]);
  }

  const totalCO2 = capsules.reduce((s, c) => s + c.co2Absorbed, 0);

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>Hello, {user?.displayName?.split(' ')[0]}</Text>
          <Text style={s.sub}>{capsules.length} capsule{capsules.length !== 1 ? 's' : ''} assigned</Text>
        </View>
        <TouchableOpacity style={s.scanFab} onPress={() => navigation.navigate('Scan')}>
          <Ionicons name="scan" size={22} color={colors.primaryText} />
        </TouchableOpacity>
      </View>
      {capsules.length > 0 && (
        <Card style={s.summaryCard}>
          <Text style={s.summaryLabel}>Total CO₂ captured</Text>
          <Text style={s.summaryValue}>{totalCO2.toFixed(0)} g</Text>
          <Text style={s.summaryNote}>across {capsules.length} capsule{capsules.length !== 1 ? 's' : ''}</Text>
        </Card>
      )}
      <SectionHeader title="Your capsules" />
      {capsules.length === 0 ? (
        <View>
          <EmptyState message="No capsules assigned yet." />
          <Button label="Add demo capsule" onPress={addDemo} variant="outline" fullWidth />
        </View>
      ) : capsules.map(cap => <CapsuleCard key={cap.id} capsule={cap} />)}
    </ScrollView>
  );
}

function CapsuleCard({ capsule }: { capsule: Capsule }) {
  const navigation = useNavigation<any>();
  const { fillPercent } = estimateCO2(capsule);
  return (
    <TouchableOpacity onPress={() => navigation.navigate('CapsuleDetail', { capsuleId: capsule.id })} activeOpacity={0.8}>
      <Card style={s.capCard}>
        <View style={s.capTop}>
          <View style={{ gap: 6 }}>
            <Text style={s.capName}>{capsule.nickname ?? capsule.id.slice(0, 10)}</Text>
            <StatusBadge status={capsule.status} />
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </View>
        <Text style={s.capMeta}>{fillPercent}% full · {capsule.cycles} cycles</Text>
        <FillBar percent={fillPercent} />
      </Card>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 80 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  greeting: { fontSize: 22, fontWeight: '700', color: colors.textPrimary },
  sub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  scanFab: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  summaryCard: { alignItems: 'center', marginBottom: spacing.md, paddingVertical: spacing.lg, borderColor: colors.primaryDim },
  summaryLabel: { color: colors.textSecondary, fontSize: 12, letterSpacing: 1 },
  summaryValue: { fontSize: 42, fontWeight: '800', color: colors.primary, marginVertical: 4 },
  summaryNote: { color: colors.textMuted, fontSize: 12 },
  capCard: { marginBottom: spacing.sm, gap: 8 },
  capTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  capName: { color: colors.textPrimary, fontWeight: '600', fontSize: 15 },
  capMeta: { color: colors.textSecondary, fontSize: 12 },
});
