import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from './Icon';
import { StatusPill } from './StatusPill';
import { formatPay, STATUS_LABEL, type Job } from '../lib/api';
import { color, radius, space, type as t } from '../theme/tokens';

export function JobCard({
  job, onPress, showStatus = false,
}: { job: Job; onPress: () => void; showStatus?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${job.title} at ${job.employer ?? 'an employer'}, ${formatPay(job)}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.topRow}>
        <Text style={styles.duration}>{job.duration.toUpperCase()}</Text>
        {showStatus ? (
          <StatusPill label={STATUS_LABEL[job.status] ?? job.status} />
        ) : job.verifiedEmployer ? (
          <View style={styles.verified}>
            <Check size={13} stroke={color.success} />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.title} numberOfLines={2}>{job.title}</Text>
      {!!job.employer && <Text style={styles.employer} numberOfLines={1}>{job.employer}</Text>}

      <Text style={styles.meta} numberOfLines={1}>
        {job.area}, {job.city} · {job.distanceKm} km
      </Text>

      <View style={styles.bottomRow}>
        <Text style={styles.pay}>{formatPay(job)}</Text>
        <Text style={styles.start} numberOfLines={1}>
          {typeof job.applicantCount === 'number'
            ? `${job.applicantCount} applicant${job.applicantCount === 1 ? '' : 's'}`
            : `Starts ${job.startsOn}`}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: color.border,
  },
  pressed: { opacity: 0.9 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  duration: { ...t.overline, color: color.orange },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedText: { ...t.caption, color: color.success, fontWeight: '600' },
  title: { ...t.h3, fontSize: 20, color: color.textPrimary, marginTop: space.sm },
  employer: { ...t.label, color: color.textTertiary, marginTop: 2 },
  meta: { ...t.caption, color: color.textSecondary, marginTop: space.sm },
  bottomRow: {
    flexDirection: 'row', alignItems: 'baseline',
    justifyContent: 'space-between', gap: space.sm, marginTop: space.md,
  },
  pay: { ...t.h3, fontSize: 21, color: color.textPrimary },
  start: { ...t.caption, color: color.textSecondary, flexShrink: 1, textAlign: 'right' },
});
