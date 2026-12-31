import React, { useState } from 'react';
import {
  Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button, Field, ScreenHeader } from '../components';
import { useAuth } from '../store/auth';
import { ApiError, request } from '../lib/api';
import { isValidPhone, normalisePhone } from '../lib/validation';
import { color, radius, space, type as t } from '../theme/tokens';

export default function Login() {
  const router = useRouter();
  const { setPendingSignup } = useAuth();

  const [mobile, setMobile] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const handleSend = async () => {
    if (!isValidPhone(mobile)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    setBusy(true);
    setError(undefined);
    try {
      const normalised = normalisePhone(mobile);
      await request('/auth/request-otp', { method: 'POST', body: { mobile: normalised } });
      setPendingSignup({ role: 'worker', name: '', mobile: normalised, email: '' });
      router.push('/otp');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not send a code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Welcome back" backTo="/Role_selection" />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoContainer}>
            <Image
              source={require('../../assets/Images/tempwage-welcome-screen.png')}
              style={styles.logo} resizeMode="contain"
              accessibilityRole="image" accessibilityLabel="TempWage"
            />
          </View>

          <Text style={styles.title}>Good to see{'\n'}you again.</Text>
          <Text style={styles.subtitle}>Log in with your mobile number.</Text>

          <Field
            label="Mobile number" placeholder="98765 43210" value={mobile}
            onChangeText={(v) => { setMobile(v); setError(undefined); }}
            error={error} keyboardType="phone-pad" textContentType="telephoneNumber"
            maxLength={14} returnKeyType="done" onSubmitEditing={handleSend}
          />

          <Button label="Send verification code" onPress={handleSend} loading={busy} />

          <Text style={styles.terms}>
            By continuing, you agree to the Terms of Service and Privacy Policy.
          </Text>

          <Button
            label="New here? Create an account" variant="secondary"
            onPress={() => router.replace('/Role_selection')}
          />

          <Text style={styles.demoNote}>
            Demo logins — worker 98765 43210 · employer 98450 12346 · admin 90000 00000.
            The code is always 2468.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: color.bg },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space['3xl'],
    maxWidth: 520, width: '100%', alignSelf: 'center',
  },
  logoContainer: {
    width: 156, height: 48, backgroundColor: color.navy, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', marginBottom: space.xl,
  },
  logo: { width: 145, height: 40 },
  title: { ...t.h1, color: color.textPrimary, marginBottom: space.md },
  subtitle: { ...t.body, color: color.textSecondary, marginBottom: space['2xl'] },
  terms: { ...t.caption, color: color.textSecondary, marginTop: space.lg, marginBottom: space.lg },
  demoNote: { ...t.caption, fontSize: 11, color: color.textSecondary, marginTop: space.xl, lineHeight: 17 },
});
