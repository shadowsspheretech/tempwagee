import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, ChipGroup, Field, Shell } from '../../components';
import { useAuth } from '../../store/auth';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { ApiError, type Job } from '../../lib/api';
import { isNonEmpty } from '../../lib/validation';
import { color, radius, space, type as t } from '../../theme/tokens';

const CATEGORIES = [
  'Events & hospitality', 'Retail & sales', 'Delivery & logistics', 'Other',
] as const;
const DURATIONS = ['One-day', 'Short-term', 'One-month'] as const;

/** Starting points drawn from the salary-and-duration component in the design. */
const PRESET: Record<string, { amount: string; unit: 'day' | 'month'; hours: string }> = {
  'One-day':    { amount: '900',   unit: 'day',   hours: '8 hours per day · 10 am – 6 pm' },
  'Short-term': { amount: '850',   unit: 'day',   hours: '8 hours per day · 10 am – 6 pm' },
  'One-month':  { amount: '19500', unit: 'month', hours: '9 hours per day · 9 am – 6 pm' },
};

type Errors = Partial<Record<'title' | 'area' | 'pay' | 'form', string>>;

export default function PostJob() {
  const router = useRouter();
  const allowed = useRequireAuth('employer');
  const { api } = useAuth();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [duration, setDuration] = useState<string>('One-day');
  const [area, setArea] = useState('');
  const [startsOn, setStartsOn] = useState('');
  const [pay, setPay] = useState(PRESET['One-day'].amount);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [posted, setPosted] = useState<Job | null>(null);

  if (!allowed) return null;

  const preset = PRESET[duration];

  const onDurationChange = (next: string) => {
    setDuration(next);
    setPay(PRESET[next].amount);
    setErrors((e) => ({ ...e, pay: undefined }));
  };

  const handlePost = async () => {
    const next: Errors = {};
    if (!isNonEmpty(title)) next.title = 'Give the role a title.';
    if (!isNonEmpty(area)) next.area = 'Where is the work?';
    if (!/^\d+$/.test(pay) || Number(pay) <= 0) next.pay = 'Enter the pay as a number.';

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      const result = await api<{ job: Job }>('/jobs', {
        method: 'POST',
        body: {
          title: title.trim(), category, area: area.trim(), duration,
          payAmount: Number(pay), payUnit: preset.unit,
          startsOn: startsOn.trim() || 'To be confirmed',
          hours: preset.hours, description: description.trim(),
        },
      });
      setPosted(result.job);
    } catch (e) {
      setErrors({ form: e instanceof ApiError ? e.message : 'Could not post that shift.' });
    } finally {
      setBusy(false);
    }
  };

  if (posted) {
    return (
      <Shell title="Post a job" backTo="/employer" scroll={false} contentWidth={620}>
        <View style={styles.done}>
          <Text style={styles.doneTitle}>
            {posted.status === 'live' ? 'Your shift is live.' : 'Your shift is queued for review.'}
          </Text>
          <Text style={styles.doneBody}>
            {posted.title} · {posted.area} · ₹{posted.payAmount.toLocaleString('en-IN')} /{' '}
            {posted.payUnit}
          </Text>
          <Text style={styles.note}>
            {posted.status === 'live'
              ? 'Nearby workers who match your requirements can see it now.'
              : 'It goes live as soon as an operations admin approves your business.'}
          </Text>
          <Button label="Back to dashboard" onPress={() => router.replace('/employer')} />
        </View>
      </Shell>
    );
  }

  return (
    <Shell title="Post a job" backTo="/employer" scroll={false} contentWidth={620}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>What do you{'\n'}need done?</Text>

          <Field
            label="Role title" placeholder="Event crew" value={title}
            onChangeText={(v) => { setTitle(v); setErrors((e) => ({ ...e, title: undefined })); }}
            error={errors.title} autoCapitalize="words"
          />

          <ChipGroup label="Category" options={CATEGORIES} value={category}
            onChange={(v) => setCategory(v as string)} />
          <ChipGroup label="Duration" options={DURATIONS} value={duration}
            onChange={(v) => onDurationChange(v as string)} />

          <Field
            label="Area" placeholder="Indiranagar, Bengaluru" value={area}
            onChangeText={(v) => { setArea(v); setErrors((e) => ({ ...e, area: undefined })); }}
            error={errors.area} autoCapitalize="words"
          />
          <Field
            label="Starts on" placeholder="Tomorrow" value={startsOn}
            onChangeText={setStartsOn}
          />
          <Field
            label={`Pay (₹ per ${preset.unit})`} placeholder={preset.amount} value={pay}
            onChangeText={(v) => {
              setPay(v.replace(/\D/g, ''));
              setErrors((e) => ({ ...e, pay: undefined }));
            }}
            error={errors.pay} keyboardType="number-pad"
          />
          <Field
            label="Description" placeholder="What the shift involves" value={description}
            onChangeText={setDescription} multiline
            style={styles.textArea}
          />

          <View style={styles.summary}>
            <Text style={styles.summaryLabel}>SHIFT SUMMARY</Text>
            <Text style={styles.summaryValue}>
              ₹{(Number(pay) || 0).toLocaleString('en-IN')} / {preset.unit}
            </Text>
            <Text style={styles.summaryHours}>{preset.hours}</Text>
          </View>

          {!!errors.form && (
            <Text style={styles.error} accessibilityLiveRegion="polite">{errors.form}</Text>
          )}

          <Button label="Post this shift" onPress={handlePost} loading={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Shell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: space.xl, paddingTop: space['2xl'], paddingBottom: space['3xl'],
    maxWidth: 620, width: '100%', alignSelf: 'center',
  },
  title: { ...t.h1, color: color.textPrimary, marginBottom: space.xl },
  textArea: { minHeight: 96, paddingTop: space.md, textAlignVertical: 'top' },
  summary: {
    backgroundColor: color.navy, borderRadius: radius.lg,
    padding: space.lg, marginBottom: space.lg,
  },
  summaryLabel: { ...t.overline, color: color.orange },
  summaryValue: { ...t.h3, color: color.textOnNavy, marginTop: space.sm },
  summaryHours: { ...t.caption, color: color.textOnNavyMuted, marginTop: space.xs },
  error: { ...t.caption, color: color.danger, marginBottom: space.md },
  done: {
    flex: 1, justifyContent: 'center', paddingHorizontal: space.xl,
    gap: space.md, maxWidth: 520, width: '100%', alignSelf: 'center',
  },
  doneTitle: { ...t.h1, color: color.textPrimary },
  doneBody: { ...t.body, color: color.textTertiary },
  note: { ...t.caption, color: color.textSecondary, marginBottom: space.lg, lineHeight: 18 },
});
