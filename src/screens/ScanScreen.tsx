import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Animated, Easing, Alert, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../theme';
import { scanNfcTag, initNfc, isNfcEnabled } from '../services/nfc';
import { getCapsule, logEvent } from '../services/db';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/UI';

type ScanState = 'idle' | 'scanning' | 'error' | 'success';

export default function ScanScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [error, setError] = useState('');
  const [nfcSupported, setNfcSupported] = useState<boolean | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [manualId, setManualId] = useState('');
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    initNfc().then(setNfcSupported);
  }, []);

  useEffect(() => {
    if (scanState === 'scanning') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.15, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulse.setValue(1);
    }
  }, [scanState]);

  async function startScan() {
    setScanState('scanning');
    setError('');
    try {
      const enabled = await isNfcEnabled();
      if (!enabled) {
        Alert.alert('NFC disabled', 'Please enable NFC in your device settings.');
        setScanState('idle');
        return;
      }
      const capsuleId = await scanNfcTag();
      await handleCapsuleId(capsuleId);
    } catch (e: any) {
      setScanState('error');
      setError(e.message ?? 'Scan failed — try again');
    }
  }

  async function handleCapsuleId(capsuleId: string) {
    const capsule = await getCapsule(capsuleId);
    if (!capsule) {
      setScanState('error');
      setError('Capsule not registered in the system');
      return;
    }
    await logEvent({ capsuleId, userId: user!.uid, eventType: 'scan' });
    setScanState('success');
    setTimeout(() => {
      navigation.navigate('ScanResult', { capsuleId });
      setScanState('idle');
    }, 600);
  }

  async function submitManualId() {
    if (!manualId.trim()) return;
    setScanState('scanning');
    try { await handleCapsuleId(manualId.trim()); }
    catch (e: any) { setScanState('error'); setError(e.message); }
  }

  const ringColor = scanState === 'error' ? colors.danger : scanState === 'success' ? colors.statusActive : scanState === 'scanning' ? colors.primary : colors.border;

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Scan capsule</Text>
      <Text style={styles.sub}>
        {nfcSupported === false ? 'NFC not supported on this device — use manual entry below' : 'Hold your phone near the NFC tag on the capsule'}
      </Text>

      {!showManual && (
        <TouchableOpacity onPress={startScan} disabled={scanState === 'scanning'} style={styles.ringWrap} activeOpacity={0.85}>
          <Animated.View style={[styles.ring, { borderColor: ringColor, transform: [{ scale: scanState === 'scanning' ? pulse : 1 }] }]}>
            <View style={[styles.ringInner, { borderColor: ringColor }]}>
              <Ionicons
                name={scanState === 'error' ? 'close-circle' : scanState === 'success' ? 'checkmark-circle' : 'scan'}
                size={52} color={ringColor} />
              <Text style={[styles.ringLabel, { color: ringColor }]}>
                {scanState === 'idle' ? 'Tap to scan' : scanState === 'scanning' ? 'Scanning…' : scanState === 'success' ? 'Found!' : 'Retry'}
              </Text>
            </View>
          </Animated.View>
        </TouchableOpacity>
      )}

      {scanState === 'error' && <Text style={styles.errorText}>{error}</Text>}

      <TouchableOpacity style={styles.fallbackBtn} onPress={() => setShowManual(!showManual)}>
        <Ionicons name={showManual ? 'scan' : 'keypad'} size={16} color={colors.textSecondary} />
        <Text style={styles.fallbackText}>{showManual ? 'Back to NFC scan' : 'Enter capsule ID manually'}</Text>
      </TouchableOpacity>

      {showManual && (
        <View style={styles.manualWrap}>
          <TextInput style={styles.input} placeholder="Paste or type capsule ID"
            placeholderTextColor={colors.textMuted} value={manualId} onChangeText={setManualId}
            autoCapitalize="none" autoCorrect={false} />
          <Button label="Look up capsule" onPress={submitManualId} fullWidth />
          <Text style={styles.hint}>The capsule ID is the Firestore document ID written on the NFC tag.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', paddingTop: spacing.xxl, paddingHorizontal: spacing.lg },
  title: { fontSize: 24, fontWeight: '800', color: colors.textPrimary, marginBottom: 6 },
  sub: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', marginBottom: spacing.xl },
  ringWrap: { marginVertical: spacing.xl },
  ring: { width: 200, height: 200, borderRadius: 100, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  ringInner: { width: 160, height: 160, borderRadius: 80, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  ringLabel: { fontSize: 13, fontWeight: '600', letterSpacing: 0.5 },
  errorText: { color: colors.danger, fontSize: 13, textAlign: 'center', marginBottom: spacing.md },
  fallbackBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: spacing.md },
  fallbackText: { color: colors.textSecondary, fontSize: 13 },
  manualWrap: { width: '100%', gap: spacing.sm, marginTop: spacing.md },
  input: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.textPrimary, fontSize: 15 },
  hint: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 4 },
});
