import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button, Field, ScreenHeader } from '../components';
import { useAuth } from '../store/auth';
import { ApiError, request } from '../lib/api';
import { isNonEmpty, isValidEmail, isValidPhone, normalisePhone } from '../lib/validation';
import { color, space, type as t } from '../theme/tokens';

type Errors = Partial<Record<'fullName' | 'mobile' | 'email' | 'form', string>>;

export default function JobSeekerRegistration() {
  const router = useRouter();
  const { setPendingSignup } = useAuth();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const handleCreate = async () => {
    const next: Errors = {};
    if (!isNonEmpty(fullName)) next.fullName = 'Enter your full name.';
    if (!isValidPhone(mobile)) next.mobile = 'Enter a valid 10-digit mobile number.';
    if (!isValidEmail(email)) next.email = 'Enter a valid email address.';

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      await request('/auth/register', {
        method: 'POST',
        body: { role: 'worker', name: fullName.trim(), mobile: normalisePhone(mobile), email: email.trim() },
      });
      setPendingSignup({
        role: 'worker', name: fullName.trim(), mobile: normalisePhone(mobile), email: email.trim(),
      });
      router.push('/otp');
    } catch (e) {
      setErrors({ form: e instanceof ApiError ? e.message : 'Could not create your account.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Create an account" backTo="/Role_selection" />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>A fresh start{'\n'}starts here.</Text>
          <Text style={styles.subtitle}>Tell us how employers should reach you.</Text>

          <Field
            label="Full name" placeholder="Arjun Kumar" value={fullName}
            onChangeText={(v) => { setFullName(v); setErrors({}); }}
            error={errors.fullName} autoCapitalize="words" textContentType="name" returnKeyType="next"
          />
          <Field
            label="Mobile number" placeholder="98765 43210" value={mobile}
            onChangeText={(v) => { setMobile(v); setErrors({}); }}
            error={errors.mobile} keyboardType="phone-pad" textContentType="telephoneNumber"
            maxLength={14} returnKeyType="next"
          />
          <Field
            label="Email address" placeholder="arjun.kumar@example.com" value={email}
            onChangeText={(v) => { setEmail(v); setErrors({}); }}
            error={errors.email} keyboardType="email-address" textContentType="emailAddress"
            autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={handleCreate}
          />

          {!!errors.form && (
            <Text style={styles.formError} accessibilityLiveRegion="polite">{errors.form}</Text>
          )}

          <Button label="Create account" onPress={handleCreate} loading={busy} />

          <Text style={styles.terms}>
            By continuing you agree to the Terms of Service and Privacy Policy.
          </Text>

          <Button
            label="I already have an account" variant="secondary"
            onPress={() => router.replace('/login')}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: color.bg },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: space.xl, paddingTop: space['2xl'], paddingBottom: space['3xl'],
    maxWidth: 520, width: '100%', alignSelf: 'center',
  },
  title: { ...t.h1, color: color.textPrimary, marginBottom: space.md },
  subtitle: { ...t.body, color: color.textSecondary, marginBottom: space['2xl'] },
  formError: { ...t.caption, color: color.danger, marginBottom: space.md },
  terms: { ...t.caption, color: color.textSecondary, marginTop: space.lg, marginBottom: space.lg },
});
