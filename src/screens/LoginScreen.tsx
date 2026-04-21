import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { colors, spacing, radius } from '../theme';
import { login, register } from '../services/auth';
import { Button } from '../components/UI';

export default function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!email || !password || (mode === 'register' && !name)) {
      Alert.alert('Missing fields', 'Please fill in all fields.'); return;
    }
    setLoading(true);
    try {
      if (mode === 'login') await login(email.trim(), password);
      else await register(email.trim(), password, name.trim());
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally { setLoading(false); }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.inner}>
        <View style={styles.logoRow}>
          <View style={styles.logoCircle} />
          <Text style={styles.logoText}>CarbonCap</Text>
        </View>
        <Text style={styles.tagline}>Capsule lifecycle management</Text>
        {mode === 'register' && (
          <TextInput style={styles.input} placeholder="Display name" placeholderTextColor={colors.textMuted}
            value={name} onChangeText={setName} autoCapitalize="words" />
        )}
        <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.textMuted}
          value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Password" placeholderTextColor={colors.textMuted}
          value={password} onChangeText={setPassword} secureTextEntry />
        <Button label={mode === 'login' ? 'Sign in' : 'Create account'} onPress={submit} loading={loading} fullWidth />
        <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'register' : 'login')} style={styles.switchRow}>
          <Text style={styles.switchText}>
            {mode === 'login' ? "Don't have an account? Register" : 'Already have an account? Sign in'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, padding: spacing.lg, justifyContent: 'center', gap: spacing.sm },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  logoCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary },
  logoText: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5 },
  tagline: { color: colors.textMuted, fontSize: 13, marginBottom: spacing.xl },
  input: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.textPrimary, fontSize: 15, marginBottom: 4 },
  switchRow: { alignItems: 'center', marginTop: spacing.sm },
  switchText: { color: colors.textSecondary, fontSize: 13 },
});
