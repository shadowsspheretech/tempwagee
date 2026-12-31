import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  Button, EmptyState, ErrorState, JobCard, Loading, Shell, StatusPill,
} from '../../components';
import { useQuery } from '../../hooks/useQuery';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { STATUS_LABEL, type Business, type Job } from '../../lib/api';
import { color, radius, space, type as t } from '../../theme/tokens';

type Dashboard = {
  business: Business | null;
  stats: { openRoles: number; applicants: number; shiftsFilled: number };
  jobs: Job[];
};

export default function EmployerDashboard() {
  const router = useRouter();
  const allowed = useRequireAuth('employer');
  const { columns } = useBreakpoint();
  const { data, loading, error, reload } = useQuery<Dashboard>(
    allowed ? '/employer/dashboard' : null,
  );

  if (!allowed) return null;

  const jobs = data?.jobs ?? [];

  return (
    <Shell title="Dashboard" contentWidth={1040}>
      <View style={styles.page}>
        {loading && <Loading />}
        {!loading && error && <ErrorState message={error} onRetry={reload} />}

        {!loading && !error && (
          <>
            <View style={styles.headerRow}>
              <View style={styles.flex}>
                <Text style={styles.title}>{data?.business?.name ?? 'Your business'}</Text>
                <Text style={styles.subtitle}>
                  {data?.business?.area ? `${data.business.area} · ` : ''}
                  {data?.business?.city ?? 'Bengaluru'}
                </Text>
              </View>
              {data?.business && (
                <StatusPill label={STATUS_LABEL[data.business.verificationStatus]} />
              )}
            </View>

            <View style={styles.statRow}>
              <Stat label="Open roles" value={String(data?.stats.openRoles ?? 0)} />
              <Stat label="Applicants" value={String(data?.stats.applicants ?? 0)} />
              <Stat label="Shifts filled" value={String(data?.stats.shiftsFilled ?? 0)} />
            </View>

            {data?.business && data.business.verificationStatus !== 'approved' && (
              <View style={styles.notice}>
                <Text style={styles.noticeTitle}>Verification in progress.</Text>
                <Text style={styles.noticeBody}>
                  You can post work now. Listings go live once an operations admin approves your
                  business.
                </Text>
                <Button
                  label="View verification"
                  variant="secondary"
                  onPress={() => router.push('/VerifyBusiness')}
                  style={styles.noticeCta}
                />
              </View>
            )}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your listings</Text>
              <Button
                label="Post a job"
                onPress={() => router.push('/employer/post-job')}
                style={styles.postCta}
              />
            </View>

            {jobs.length === 0 ? (
              <EmptyState
                title="Post your first shift."
                body="Tell us what you need and when. Nearby workers who match will see it straight away."
                actionLabel="Post a job"
                onAction={() => router.push('/employer/post-job')}
              />
            ) : (
              <View style={styles.grid}>
                {jobs.map((job) => (
                  <View
                    key={job.id}
                    style={[styles.gridItem, { width: columns === 1 ? '100%' : `${100 / columns}%` }]}
                  >
                    <JobCard
                      job={job}
                      showStatus
                      onPress={() => router.push(`/employer/job/${job.id}` as never)}
                    />
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </View>
    </Shell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: space.xl, gap: space.lg },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  title: { ...t.h1, color: color.textPrimary },
  subtitle: { ...t.caption, color: color.textSecondary, marginTop: space.xs },
  statRow: { flexDirection: 'row', gap: space.md },
  stat: {
    flex: 1, backgroundColor: color.surface, borderRadius: radius.md,
    borderWidth: 1, borderColor: color.border, padding: space.lg,
  },
  statValue: { ...t.h3, fontSize: 26, color: color.textPrimary },
  statLabel: { ...t.caption, color: color.textSecondary, marginTop: space.xs },
  notice: { backgroundColor: color.accentSoft, borderRadius: radius.lg, padding: space.lg },
  noticeTitle: { ...t.label, fontWeight: '800', color: color.textPrimary },
  noticeBody: { ...t.caption, color: color.textTertiary, marginTop: space.xs, lineHeight: 18 },
  noticeCta: { marginTop: space.md, maxWidth: 220 },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: space.md, marginTop: space.sm,
  },
  sectionTitle: { ...t.title, color: color.textPrimary },
  postCta: { width: 160 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.sm },
  gridItem: { padding: space.sm },
});
