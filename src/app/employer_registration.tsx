import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button, ChipGroup, Field, ScreenHeader } from '../components';
import { useAuth } from '../store/auth';
import { ApiError, request } from '../lib/api';
import { isNonEmpty, isValidEmail, isValidPhone, normalisePhone } from '../lib/validation';
import { color, space, type as t } from '../theme/tokens';

const CATEGORIES = ['Food & hospitality', 'Events', 'Retail & grocery', 'Logistics', 'Other'] as const;

type Errors = Partial<
  Record<'businessName' | 'contactName' | 'workMobile' | 'businessEmail' | 'form', string>
>;

export default function EmployerRegistration() {
  const router = useRouter();
  const { setPendingSignup } = useAuth();

  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [workMobile, setWorkMobile] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [area, setArea] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const handleContinue = async () => {
    const next: Errors = {};
    if (!isNonEmpty(businessName)) next.businessName = 'Enter your business name.';
    if (!isNonEmpty(contactName)) next.contactName = 'Enter a contact name.';
    if (!isValidPhone(workMobile)) next.workMobile = 'Enter a valid 10-digit mobile number.';
    if (!isValidEmail(businessEmail)) next.businessEmail = 'Enter a valid email address.';

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      const mobile = normalisePhone(workMobile);
      await request('/auth/register', {
        method: 'POST',
        body: { role: 'employer', name: contactName.trim(), mobile, email: businessEmail.trim() },
      });
      setPendingSignup({
        role: 'employer',
        name: contactName.trim(),
        mobile,
        email: businessEmail.trim(),
        business: { name: businessName.trim(), category, area: area.trim() },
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
      <ScreenHeader title="Join as an employer" backTo="/Role_selection" />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.mainTitle}>Great teams.{'\n'}Built locally.</Text>
          <Text style={styles.subtitle}>Set up your business in a few simple steps.</Text>

          <Field
            label="Business name" placeholder="The Local Table" value={businessName}
            onChangeText={(v) => { setBusinessName(v); setErrors({}); }}
            error={errors.businessName} autoCapitalize="words"
          />

          <ChipGroup
            label="Category" options={CATEGORIES} value={category}
            onChange={(v) => setCategory(v as string)}
          />

          <Field
            label="Area" placeholder="Koramangala, Bengaluru" value={area}
            onChangeText={setArea} autoCapitalize="words"
          />
          <Field
            label="Contact name" placeholder="Priya Sharma" value={contactName}
            onChangeText={(v) => { setContactName(v); setErrors({}); }}
            error={errors.contactName} autoCapitalize="words" textContentType="name"
          />
          <Field
            label="Work mobile" placeholder="98450 12345" value={workMobile}
            onChangeText={(v) => { setWorkMobile(v); setErrors({}); }}
            error={errors.workMobile} keyboardType="phone-pad"
            textContentType="telephoneNumber" maxLength={14}
          />
          <Field
            label="Business email" placeholder="priya@localtable.example" value={businessEmail}
            onChangeText={(v) => { setBusinessEmail(v); setErrors({}); }}
            error={errors.businessEmail} keyboardType="email-address"
            textContentType="emailAddress" autoCapitalize="none" autoCorrect={false}
            returnKeyType="done" onSubmitEditing={handleContinue}
          />

          {!!errors.form && (
            <Text style={styles.formError} accessibilityLiveRegion="polite">{errors.form}</Text>
          )}

          <Button label="Continue to verification" onPress={handleContinue} loading={busy} />

          <Text style={styles.footerNote}>
            We verify every business before it can hire. No documents are uploaded in this demo.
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
    paddingHorizontal: space.xl, paddingTop: space['2xl'], paddingBottom: space['3xl'],
    maxWidth: 560, width: '100%', alignSelf: 'center',
  },
  mainTitle: { ...t.h1, color: color.textPrimary },
  subtitle: { ...t.body, color: color.textTertiary, marginTop: space.md, marginBottom: space.xl },
  formError: { ...t.caption, color: color.danger, marginBottom: space.md },
  footerNote: { ...t.caption, color: color.textSecondary, marginTop: space.lg },
});
