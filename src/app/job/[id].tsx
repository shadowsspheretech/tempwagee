import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import {
  Button, Check, ErrorState, Loading, Shell, StatusPill,
} from '../../components';
import { useAuth } from '../../store/auth';
import { useQuery } from '../../hooks/useQuery';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { ApiError, formatPay, STATUS_LABEL, type Job } from '../../lib/api';
import { color, radius, space, type as t } from '../../theme/tokens';

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const allowed = useRequireAuth('worker');
  const { api } = useAuth();

  const { data, loading, error, reload } = useQuery<{ job: Job }>(
    allowed && id ? `/jobs/${id}` : null,
  );

  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  if (!allowed) return null;

  const job = data?.job;
  const application = job?.myApplication ?? null;

  const handleApply = async () => {
    if (!job) return;
    setApplying(true);
    setApplyError(null);
    try {
      await api(`/jobs/${job.id}/apply`, { method: 'POST' });
      reload();
    } catch (e) {
      setApplyError(e instanceof ApiError ? e.message : 'Could not send your application.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <Shell title={job?.title ?? 'Opportunity'} backTo="/jobs" scroll={false} contentWidth={760}>

      {loading && <Loading />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && job && (
        <>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>{job.duration.toUpperCase()}</Text>
              <Text style={styles.heroTitle}>{job.title}</Text>
              <Text style={styles.heroEmployer}>{job.employer}</Text>

              <View style={styles.payBlock}>
                <Text style={styles.payAmount}>{formatPay(job)}</Text>
                <Text style={styles.payHours}>{job.hours}</Text>
              </View>
            </View>

            {!!job.description && <Text style={styles.description}>{job.description}</Text>}

            <View style={styles.card}>
              <Row label="Starts" value={job.startsOn} />
              <Row label="Location" value={`${job.area}, ${job.city}`} />
              <Row label="Distance" value={`${job.distanceKm} km away`} />
              <Row label="Category" value={job.category} />
            </View>

            {job.verifiedEmployer && (
              <View style={styles.verifiedCard}>
                <Check size={16} stroke={color.success} />
                <Text style={styles.verifiedText}>
                  {job.employer} is a verified employer on TempWage.
                </Text>
              </View>
            )}

            {application && (
              <View style={styles.appliedCard}>
                <Text style={styles.appliedTitle}>Your application</Text>
                <StatusPill label={STATUS_LABEL[application.status] ?? application.status} />
                <Text style={styles.appliedBody}>
                  The employer can message you from here. Check Messages for replies.
                </Text>
              </View>
            )}

            {!!applyError && (
              <Text style={styles.error} accessibilityLiveRegion="polite">{applyError}</Text>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Button
              label={application ? 'Application sent' : 'Apply for this shift'}
              onPress={handleApply}
              loading={applying}
              disabled={!!application}
            />
          </View>
        </>
      )}
    </Shell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.xl, gap: space.lg, maxWidth: 720, width: '100%', alignSelf: 'center',
  },
  hero: { backgroundColor: color.navy, borderRadius: radius.xl, padding: space.xl },
  heroLabel: { ...t.overline, color: color.orange },
  heroTitle: { ...t.h2, color: color.textOnNavy, marginTop: space.sm },
  heroEmployer: { ...t.body, color: color.textOnNavyMuted, marginTop: 2 },
  payBlock: {
    backgroundColor: color.surface, borderRadius: radius.lg,
    padding: space.lg, marginTop: space.lg,
  },
  payAmount: { ...t.h2, color: color.textPrimary },
  payHours: { ...t.caption, color: color.textSecondary, marginTop: space.xs },
  description: { ...t.body, color: color.textTertiary, lineHeight: 22 },
  card: {
    backgroundColor: color.surface, borderRadius: radius.lg, padding: space.lg,
    borderWidth: 1, borderColor: color.border, gap: space.md,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.lg },
  rowLabel: { ...t.label, color: color.textSecondary },
  rowValue: { ...t.label, color: color.textPrimary, flexShrink: 1, textAlign: 'right' },
  verifiedCard: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm,
    backgroundColor: color.surface, borderRadius: radius.lg, padding: space.lg,
    borderWidth: 1, borderColor: color.border,
  },
  verifiedText: { ...t.caption, color: color.textTertiary, flex: 1 },
  appliedCard: {
    backgroundColor: color.accentSoft, borderRadius: radius.lg,
    padding: space.lg, gap: space.sm, alignItems: 'flex-start',
  },
  appliedTitle: { ...t.label, fontWeight: '800', color: color.textPrimary },
  appliedBody: { ...t.caption, color: color.textTertiary, lineHeight: 18 },
  error: { ...t.caption, color: color.danger },
  footer: {
    backgroundColor: color.surface, paddingHorizontal: space.xl, paddingVertical: space.md,
    borderTopWidth: 1, borderTopColor: color.border,
  },
});
