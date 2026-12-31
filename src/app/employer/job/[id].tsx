import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import {
  Button, EmptyState, ErrorState, Loading, Shell, StatusPill,
} from '../../../components';
import { useAuth } from '../../../store/auth';
import { useQuery } from '../../../hooks/useQuery';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { ApiError, formatPay, STATUS_LABEL, type Application, type Job } from '../../../lib/api';
import { color, radius, space, type as t } from '../../../theme/tokens';

export default function JobApplicants() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const allowed = useRequireAuth('employer');
  const { api } = useAuth();

  const job = useQuery<{ job: Job }>(allowed && id ? `/jobs/${id}` : null);
  const apps = useQuery<{ applications: Application[] }>(
    allowed && id ? `/jobs/${id}/applications` : null,
  );

  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!allowed) return null;

  const decide = async (applicationId: number, status: string) => {
    setBusyId(applicationId);
    setError(null);
    try {
      await api(`/applications/${applicationId}`, { method: 'PATCH', body: { status } });
      apps.reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not update that application.');
    } finally {
      setBusyId(null);
    }
  };

  const applications = apps.data?.applications ?? [];

  return (
    <Shell
      title={job.data?.job.title ?? 'Applicants'}
      backTo="/employer"
      scroll={false}
      contentWidth={780}
    >

      {(job.loading || apps.loading) && <Loading />}
      {!job.loading && job.error && <ErrorState message={job.error} onRetry={job.reload} />}

      {!job.loading && !job.error && (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {job.data?.job && (
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>{job.data.job.duration.toUpperCase()}</Text>
              <Text style={styles.heroTitle}>{job.data.job.title}</Text>
              <Text style={styles.heroMeta}>
                {job.data.job.area} · {formatPay(job.data.job)} · starts {job.data.job.startsOn}
              </Text>
              <View style={styles.heroPill}>
                <StatusPill label={STATUS_LABEL[job.data.job.status] ?? job.data.job.status} />
              </View>
            </View>
          )}

          <Text style={styles.sectionTitle}>
            {applications.length} {applications.length === 1 ? 'applicant' : 'applicants'}
          </Text>

          {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}

          {applications.length === 0 && !apps.loading && (
            <EmptyState
              title="No applicants yet."
              body="Workers nearby who match this shift will appear here."
            />
          )}

          {applications.map((application) => (
            <View key={application.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.flex}>
                  <Text style={styles.name}>{application.workerName}</Text>
                  <Text style={styles.meta}>
                    {application.workerRating ? `${application.workerRating} / 5 · ` : ''}
                    {application.workerCompletedJobs ?? 0} completed shifts
                  </Text>
                </View>
                <StatusPill label={STATUS_LABEL[application.status] ?? application.status} />
              </View>

              {application.status !== 'accepted' && application.status !== 'declined' && (
                <View style={styles.actions}>
                  <Button
                    label="Accept"
                    onPress={() => decide(application.id, 'accepted')}
                    loading={busyId === application.id}
                    style={styles.flex}
                  />
                  <Button
                    label="Decline"
                    variant="secondary"
                    onPress={() => decide(application.id, 'declined')}
                    disabled={busyId === application.id}
                    style={styles.flex}
                  />
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      )}
    </Shell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    padding: space.xl, gap: space.md, maxWidth: 760, width: '100%', alignSelf: 'center',
  },
  hero: { backgroundColor: color.navy, borderRadius: radius.xl, padding: space.xl },
  heroLabel: { ...t.overline, color: color.orange },
  heroTitle: { ...t.h2, color: color.textOnNavy, marginTop: space.sm },
  heroMeta: { ...t.caption, color: color.textOnNavyMuted, marginTop: space.xs },
  heroPill: { marginTop: space.md, alignSelf: 'flex-start' },
  sectionTitle: { ...t.title, color: color.textPrimary, marginTop: space.sm },
  error: { ...t.caption, color: color.danger },
  card: {
    backgroundColor: color.surface, borderRadius: radius.lg,
    borderWidth: 1, borderColor: color.border, padding: space.lg,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  name: { ...t.title, fontSize: 16, color: color.textPrimary },
  meta: { ...t.caption, color: color.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', gap: space.md, marginTop: space.lg },
});
