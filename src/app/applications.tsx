import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { EmptyState, ErrorState, Loading, Shell, StatusPill } from '../components';
import { useQuery } from '../hooks/useQuery';
import { useRequireAuth } from '../hooks/useRequireAuth';
import { formatPay, STATUS_LABEL, type Application } from '../lib/api';
import { color, radius, space, type as t } from '../theme/tokens';

export default function MyApplications() {
  const router = useRouter();
  const allowed = useRequireAuth('worker');
  const { data, loading, error, reload } = useQuery<{ applications: Application[] }>(
    allowed ? '/worker/applications' : null,
  );

  if (!allowed) return null;

  const applications = data?.applications ?? [];

  return (
    <Shell title="My applications" contentWidth={860}>
      <View style={styles.page}>
        <Text style={styles.heading}>Where you've applied</Text>

        {loading && <Loading />}
        {!loading && error && <ErrorState message={error} onRetry={reload} />}

        {!loading && !error && applications.length === 0 && (
          <EmptyState
            title="No applications yet."
            body="Apply for a shift and it will show up here with its status."
            actionLabel="Find work"
            onAction={() => router.replace('/jobs')}
          />
        )}

        {!loading && !error && applications.map((application) => (
          <Pressable
            key={application.id}
            onPress={() => application.job && router.push(`/job/${application.jobId}` as never)}
            accessibilityRole="button"
            accessibilityLabel={`${application.job?.title ?? 'Application'}, ${STATUS_LABEL[application.status]}`}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.cardHeader}>
              <View style={styles.flex}>
                <Text style={styles.title}>{application.job?.title ?? 'Opportunity'}</Text>
                <Text style={styles.meta}>
                  {application.job?.employer}
                  {application.job ? ` · ${application.job.area}` : ''}
                </Text>
              </View>
              <StatusPill label={STATUS_LABEL[application.status] ?? application.status} />
            </View>

            {application.job && (
              <Text style={styles.pay}>
                {formatPay(application.job)} · starts {application.job.startsOn}
              </Text>
            )}
          </Pressable>
        ))}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: space.xl, gap: space.md },
  heading: { ...t.h2, color: color.textPrimary, marginBottom: space.sm },
  card: {
    backgroundColor: color.surface, borderRadius: radius.lg,
    borderWidth: 1, borderColor: color.border, padding: space.lg,
  },
  pressed: { opacity: 0.9 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  title: { ...t.title, fontSize: 17, color: color.textPrimary },
  meta: { ...t.caption, color: color.textSecondary, marginTop: 2 },
  pay: { ...t.label, color: color.textPrimary, marginTop: space.md },
});
