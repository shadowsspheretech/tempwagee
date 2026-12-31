import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button, ChipGroup, Field, ScreenHeader } from '../components';
import { useAuth } from '../store/auth';
import { useRequireAuth } from '../hooks/useRequireAuth';
import { ApiError } from '../lib/api';
import { color, radius, space, type as t } from '../theme/tokens';

const SKILLS = ['Events', 'Hospitality', 'Retail', 'Delivery', 'Warehouse', 'Cleaning'] as const;
const EXPERIENCE = ['First job', 'Under 1 year', '1–2 years', '3+ years'] as const;
const AVAILABILITY = ['One-day', 'Short-term', 'One-month'] as const;

export default function WorkerProfileSetup() {
  const router = useRouter();
  const allowed = useRequireAuth('worker');
  const { user, profile, api, refresh } = useAuth();

  const [city, setCity] = useState(user?.city ?? 'Bengaluru');
  const [skills, setSkills] = useState<string[]>(profile?.skills ?? []);
  const [experience, setExperience] = useState(profile?.experience ?? '');
  const [availability, setAvailability] = useState<string[]>(profile?.availability ?? []);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!allowed) return null;

  const canContinue =
    city.trim().length > 0 && skills.length > 0 && experience.length > 0 && availability.length > 0;

  const handleStart = async () => {
    if (!canContinue) {
      setError('Fill in your city, skills, experience and availability to continue.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await api('/worker/profile', {
        method: 'PUT',
        body: { city: city.trim(), skills, experience, availability },
      });
      await refresh();
      router.replace('/jobs');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save your preferences.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Build your profile" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Show what{'\n'}you can do.</Text>
        <Text style={styles.step}>STEP 1 OF 1 · YOUR WORK PREFERENCES</Text>

        <Field
          label="Your city" placeholder="Bengaluru" value={city}
          onChangeText={(v) => { setCity(v); setError(null); }} autoCapitalize="words"
        />

        <ChipGroup
          label="Skills" options={SKILLS} value={skills} multi
          onChange={(v) => { setSkills(v as string[]); setError(null); }}
        />
        <ChipGroup
          label="Experience" options={EXPERIENCE} value={experience}
          onChange={(v) => { setExperience(v as string); setError(null); }}
        />
        <ChipGroup
          label="Availability" options={AVAILABILITY} value={availability} multi
          onChange={(v) => { setAvailability(v as string[]); setError(null); }}
        />

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>You're in control</Text>
          <Text style={styles.infoBody}>
            Your preferences shape which opportunities you see. You can change them any time.
          </Text>
        </View>

        {!!error && (
          <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>
        )}

        <Button
          label="Start exploring jobs" onPress={handleStart}
          loading={busy} disabled={!canContinue} style={styles.cta}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: color.bg },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: space.xl, paddingTop: space['2xl'], paddingBottom: space['3xl'],
    maxWidth: 640, width: '100%', alignSelf: 'center',
  },
  title: { ...t.h1, color: color.textPrimary },
  step: { ...t.overline, color: color.textTertiary, marginTop: space.md, marginBottom: space.xl },
  infoCard: { backgroundColor: color.accentSoft, borderRadius: radius.lg, padding: space.lg },
  infoTitle: { ...t.label, fontWeight: '800', color: color.textPrimary, marginBottom: space.sm },
  infoBody: { ...t.caption, color: color.textTertiary, lineHeight: 18 },
  error: { ...t.caption, color: color.danger, marginTop: space.lg },
  cta: { marginTop: space.lg },
});
