import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, ChipGroup, Field, Shell } from '../components';
import { useAuth } from '../store/auth';
import { useRequireAuth } from '../hooks/useRequireAuth';
import { ApiError } from '../lib/api';
import { color, radius, space, type as t } from '../theme/tokens';

const SKILLS = ['Events', 'Hospitality', 'Retail', 'Delivery', 'Warehouse', 'Cleaning'] as const;
const EXPERIENCE = ['First job', 'Under 1 year', '1–2 years', '3+ years'] as const;
const AVAILABILITY = ['One-day', 'Short-term', 'One-month'] as const;

export default function Profile() {
  const allowed = useRequireAuth('worker');
  const { user, profile, api, refresh, signOut } = useAuth();

  const [city, setCity] = useState(user?.city ?? '');
  const [skills, setSkills] = useState<string[]>(profile?.skills ?? []);
  const [experience, setExperience] = useState(profile?.experience ?? '');
  const [availability, setAvailability] = useState<string[]>(profile?.availability ?? []);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!allowed) return null;

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      await api('/worker/profile', {
        method: 'PUT',
        body: { city: city.trim(), skills, experience, availability },
      });
      await refresh();
      setStatus('Saved. Your preferences are up to date.');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save your preferences.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Profile" contentWidth={680}>
      <View style={styles.page}>
        <View style={styles.identity}>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.meta}>
            +91 {user?.mobile}
            {user?.email ? ` · ${user.email}` : ''}
          </Text>
          {!!profile && (
            <Text style={styles.stats}>
              {profile.rating > 0 ? `${profile.rating} / 5 rating · ` : ''}
              {profile.completedJobs} completed {profile.completedJobs === 1 ? 'shift' : 'shifts'}
            </Text>
          )}
        </View>

        <Field label="Your city" placeholder="Bengaluru" value={city}
          onChangeText={setCity} autoCapitalize="words" />

        <ChipGroup label="Skills" options={SKILLS} value={skills} multi
          onChange={(v) => setSkills(v as string[])} />
        <ChipGroup label="Experience" options={EXPERIENCE} value={experience}
          onChange={(v) => setExperience(v as string)} />
        <ChipGroup label="Availability" options={AVAILABILITY} value={availability} multi
          onChange={(v) => setAvailability(v as string[])} />

        {!!status && <Text style={styles.ok} accessibilityLiveRegion="polite">{status}</Text>}
        {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}

        <Button label="Save preferences" onPress={handleSave} loading={busy} />
        <Button label="Sign out" variant="secondary" onPress={signOut} style={styles.signOut} />
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.xl },
  identity: {
    backgroundColor: color.navy, borderRadius: radius.xl,
    padding: space.xl, marginBottom: space.xl,
  },
  name: { ...t.h2, color: color.textOnNavy },
  meta: { ...t.caption, color: color.textOnNavyMuted, marginTop: space.xs },
  stats: { ...t.label, color: color.orange, marginTop: space.md },
  ok: { ...t.caption, color: color.success, marginBottom: space.sm },
  error: { ...t.caption, color: color.danger, marginBottom: space.sm },
  signOut: { marginTop: space.md },
});
