import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import {
  Button, ChipGroup, Check, EmptyState, ErrorState, Loading, Shell, StatusPill,
} from '../../components';
import { useAuth } from '../../store/auth';
import { useQuery } from '../../hooks/useQuery';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import {
  ApiError, formatPay, STATUS_LABEL,
  type Analytics, type Business, type Dispute, type Job, type Report, type User,
} from '../../lib/api';
import { color, radius, space, type as t } from '../../theme/tokens';

const META: Record<string, { title: string; blurb: string }> = {
  users:        { title: 'User management',       blurb: 'Manage access and keep the community accountable.' },
  verification: { title: 'Employer verification', blurb: 'Review business details before granting a verified badge.' },
  reports:      { title: 'Reports & safety',      blurb: 'Triage community reports and record the outcome.' },
  disputes:     { title: 'Dispute resolution',    blurb: 'Review evidence and keep both sides informed.' },
  moderation:   { title: 'Job moderation',        blurb: 'Keep opportunities clear, safe and relevant.' },
  analytics:    { title: 'Marketplace analytics', blurb: 'Turn marketplace signals into better decisions.' },
};

export default function AdminSection() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const allowed = useRequireAuth('admin');
  const meta = META[section ?? ''] ?? { title: 'Operations', blurb: '' };

  if (!allowed) return null;

  return (
    <Shell title={meta.title} contentWidth={1000}>
      <View style={styles.page}>
        <Text style={styles.heading}>{meta.title}</Text>
        <Text style={styles.blurb}>{meta.blurb}</Text>

        {section === 'users' && <Users />}
        {section === 'verification' && <Verification />}
        {section === 'reports' && <Reports />}
        {section === 'disputes' && <Disputes />}
        {section === 'moderation' && <Moderation />}
        {section === 'analytics' && <AnalyticsPanel />}
      </View>
    </Shell>
  );
}

/* ──────────────────────────────────────────────────────── shared pieces */

function MasterDetail({ list, detail }: { list: React.ReactNode; detail: React.ReactNode }) {
  const { isWide } = useBreakpoint();
  if (!isWide) return <>{list}{detail}</>;
  return (
    <View style={styles.split}>
      <View style={styles.splitList}>{list}</View>
      <View style={styles.splitDetail}>{detail}</View>
    </View>
  );
}

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      {!!title && <Text style={styles.cardTitle}>{title}</Text>}
      {children}
    </View>
  );
}

function useMutation(onDone: () => void) {
  const { api } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (key: string, path: string, body: unknown) => {
    setBusyId(key);
    setError(null);
    try {
      await api(path, { method: 'PATCH', body });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'That change did not save.');
    } finally {
      setBusyId(null);
    }
  };

  return { run, busyId, error };
}

/* ──────────────────────────────────────────────────────────────── users */

function Users() {
  const { data, loading, error, reload } = useQuery<{ users: User[] }>('/admin/users');
  const mutation = useMutation(reload);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const users = data?.users ?? [];
  const selected = users.find((u) => u.id === selectedId) ?? users[0];

  return (
    <MasterDetail
      list={
      <Card title="Community directory">
        {users.map((user) => (
          <Pressable
            key={user.id}
            onPress={() => setSelectedId(user.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: user.id === selected?.id }}
            style={[styles.listRow, user.id === selected?.id && styles.listRowActive]}
          >
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>{user.name}</Text>
              <Text style={styles.rowMeta}>
                {user.role} · joined {user.createdAt.slice(0, 10)}
              </Text>
            </View>
            <StatusPill label={STATUS_LABEL[user.status]} />
          </Pressable>
        ))}
      </Card>
      }
      detail={selected && (
        <Card title={`Selected · ${selected.name}`}>
          <Text style={styles.rowMeta}>
            {selected.email ?? 'No email'} · {selected.city ?? '—'} ·{' '}
            {selected.completedJobs ?? 0} completed jobs
          </Text>

          {!!mutation.error && <Text style={styles.error}>{mutation.error}</Text>}

          {selected.role !== 'admin' && (
            <Button
              label={selected.status === 'suspended' ? 'Restore account' : 'Suspend account'}
              variant={selected.status === 'suspended' ? 'primary' : 'secondary'}
              loading={mutation.busyId === String(selected.id)}
              onPress={() =>
                mutation.run(String(selected.id), `/admin/users/${selected.id}`, {
                  status: selected.status === 'suspended' ? 'active' : 'suspended',
                })
              }
              style={styles.actionButton}
            />
          )}
        </Card>
      )}
    />
  );
}

/* ─────────────────────────────────────────────────────── verification */

function Verification() {
  const { data, loading, error, reload } = useQuery<{ verifications: Business[] }>(
    '/admin/verifications',
  );
  const mutation = useMutation(reload);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const items = data?.verifications ?? [];
  const selected = items.find((v) => v.id === selectedId) ?? items[0];

  return (
    <MasterDetail
      list={
      <Card title="Review queue">
        {items.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => setSelectedId(item.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: item.id === selected?.id }}
            style={[styles.listRow, item.id === selected?.id && styles.listRowActive]}
          >
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>{item.name}</Text>
              <Text style={styles.rowMeta}>Submitted {item.submittedAt.slice(0, 10)}</Text>
            </View>
            <StatusPill label={STATUS_LABEL[item.verificationStatus]} />
          </Pressable>
        ))}
      </Card>
      }
      detail={selected && (
        <Card title={selected.name}>
          <Text style={styles.rowMeta}>
            {selected.category}
            {selected.area ? ` · ${selected.area}` : ''} · {selected.city}
          </Text>

          <Text style={styles.sectionLabel}>BUSINESS CHECKLIST</Text>
          {selected.checklist.map((item) => (
            <View key={item.label} style={styles.checkRow}>
              <Check size={15} stroke={item.done ? color.success : color.border} />
              <Text style={[styles.checkText, !item.done && styles.checkTextOff]}>
                {item.label}
              </Text>
            </View>
          ))}

          <Text style={styles.meta}>Registration: {selected.registrationNo || '—'}</Text>
          <Text style={styles.meta}>Contact: {selected.contactName || '—'}</Text>
          <Text style={styles.meta}>Document: {selected.document || 'Not supplied'}</Text>

          {!!mutation.error && <Text style={styles.error}>{mutation.error}</Text>}

          <Button
            label="Approve business"
            loading={mutation.busyId === `approve-${selected.id}`}
            onPress={() =>
              mutation.run(`approve-${selected.id}`, `/admin/verifications/${selected.id}`, {
                status: 'approved',
              })
            }
            style={styles.actionButton}
          />
          <Button
            label="Request clearer document"
            variant="secondary"
            loading={mutation.busyId === `doc-${selected.id}`}
            onPress={() =>
              mutation.run(`doc-${selected.id}`, `/admin/verifications/${selected.id}`, {
                status: 'needs_document',
              })
            }
            style={styles.stackedButton}
          />
        </Card>
      )}
    />
  );
}

/* ─────────────────────────────────────────────────────────────── reports */

function Reports() {
  const { data, loading, error, reload } = useQuery<{ reports: Report[] }>('/admin/reports');
  const mutation = useMutation(reload);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const reports = data?.reports ?? [];
  const selected = reports.find((r) => r.id === selectedId) ?? reports[0];

  if (reports.length === 0) {
    return <EmptyState title="Nothing reported." body="Community reports will appear here." />;
  }

  return (
    <MasterDetail
      list={
      <Card title="Reported activity">
        {reports.map((report) => (
          <Pressable
            key={report.id}
            onPress={() => setSelectedId(report.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: report.id === selected?.id }}
            style={[styles.listRow, report.id === selected?.id && styles.listRowActive]}
          >
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>
                {report.reference} · {report.reason}
              </Text>
              <Text style={styles.rowMeta}>{report.priority} priority</Text>
            </View>
            <StatusPill label={STATUS_LABEL[report.status]} />
          </Pressable>
        ))}
      </Card>
      }
      detail={selected && (
        <Card title={`${selected.reference} · ${selected.reason}`}>
          <Text style={styles.rowMeta}>
            Reported by a {selected.reporterRole} · {selected.createdAt.slice(0, 10)}
          </Text>
          <Text style={styles.quote}>{selected.detail}</Text>
          {!!selected.relatedListing && (
            <Text style={styles.meta}>Related listing: {selected.relatedListing}</Text>
          )}

          {!!mutation.error && <Text style={styles.error}>{mutation.error}</Text>}

          <Button
            label="Escalate for review"
            loading={mutation.busyId === `esc-${selected.id}`}
            onPress={() =>
              mutation.run(`esc-${selected.id}`, `/admin/reports/${selected.id}`, {
                status: 'escalated',
              })
            }
            style={styles.actionButton}
          />
          <Button
            label="Mark resolved"
            variant="secondary"
            loading={mutation.busyId === `res-${selected.id}`}
            onPress={() =>
              mutation.run(`res-${selected.id}`, `/admin/reports/${selected.id}`, {
                status: 'resolved',
              })
            }
            style={styles.stackedButton}
          />
        </Card>
      )}
    />
  );
}

/* ────────────────────────────────────────────────────────────── disputes */

function Disputes() {
  const { data, loading, error, reload } = useQuery<{ disputes: Dispute[] }>('/admin/disputes');
  const mutation = useMutation(reload);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const disputes = data?.disputes ?? [];
  const selected = disputes.find((d) => d.id === selectedId) ?? disputes[0];

  if (disputes.length === 0) {
    return <EmptyState title="No open cases." body="Payment disputes will appear here." />;
  }

  return (
    <MasterDetail
      list={
      <Card title="Active disputes">
        {disputes.map((dispute) => (
          <Pressable
            key={dispute.id}
            onPress={() => setSelectedId(dispute.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: dispute.id === selected?.id }}
            style={[styles.listRow, dispute.id === selected?.id && styles.listRowActive]}
          >
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>
                {dispute.caseRef} · {dispute.workerName}
              </Text>
              <Text style={styles.rowMeta}>₹{dispute.amount.toLocaleString('en-IN')}</Text>
            </View>
            <StatusPill label={STATUS_LABEL[dispute.status]} />
          </Pressable>
        ))}
      </Card>
      }
      detail={selected && (
        <>
          <Card title={`${selected.caseRef} · ${selected.reason}`}>
            <Text style={styles.rowMeta}>
              {selected.workerName} ↔ {selected.businessName}
            </Text>
            <Text style={styles.meta}>
              {selected.jobTitle} · ₹{selected.amount.toLocaleString('en-IN')}
            </Text>

            <Text style={styles.sectionLabel}>EVIDENCE TIMELINE</Text>
            {selected.timeline.map((entry, i) => (
              <View key={`${entry.time}-${i}`} style={styles.timelineRow}>
                <Text style={styles.timelineTime}>{entry.time}</Text>
                <Text style={styles.timelineEvent}>{entry.event}</Text>
              </View>
            ))}
          </Card>

          <View style={styles.navyCard}>
            <Text style={styles.navyTitle}>Record a fair outcome.</Text>
            <Text style={styles.navyBody}>
              Demo action only. No funds move and no real accounts are affected.
            </Text>

            {!!mutation.error && <Text style={styles.errorOnNavy}>{mutation.error}</Text>}

            <Button
              label="Request more evidence"
              variant="secondary"
              loading={mutation.busyId === `ev-${selected.id}`}
              onPress={() =>
                mutation.run(`ev-${selected.id}`, `/admin/disputes/${selected.id}`, {
                  status: 'awaiting_evidence',
                })
              }
              style={styles.actionButton}
            />
            <Button
              label="Resolve in worker's favour"
              loading={mutation.busyId === `rw-${selected.id}`}
              onPress={() =>
                mutation.run(`rw-${selected.id}`, `/admin/disputes/${selected.id}`, {
                  status: 'resolved_worker',
                })
              }
              style={styles.stackedButton}
            />
          </View>
        </>
      )}
    />
  );
}

/* ──────────────────────────────────────────────────────────── moderation */

function Moderation() {
  const { data, loading, error, reload } = useQuery<{ jobs: Job[] }>('/admin/moderation');
  const mutation = useMutation(reload);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const jobs = data?.jobs ?? [];

  if (jobs.length === 0) {
    return <EmptyState title="Nothing to moderate." body="Flagged listings will appear here." />;
  }

  return (
    <Card title="Jobs requiring review">
      {!!mutation.error && <Text style={styles.error}>{mutation.error}</Text>}

      {jobs.map((job) => (
        <View key={job.id} style={styles.moderationRow}>
          <View style={styles.flex}>
            <Text style={styles.rowTitle}>{job.title}</Text>
            <Text style={styles.rowMeta}>
              {job.employer} · {formatPay(job)}
            </Text>
          </View>

          <View style={styles.moderationActions}>
            <StatusPill label={STATUS_LABEL[job.status] ?? job.status} />
            {job.status === 'needs_review' && (
              <View style={styles.moderationButtons}>
                <Button
                  label="Approve"
                  loading={mutation.busyId === `ok-${job.id}`}
                  onPress={() => mutation.run(`ok-${job.id}`, `/admin/jobs/${job.id}`, { status: 'approved' })}
                  style={styles.smallButton}
                />
                <Button
                  label="Remove"
                  variant="secondary"
                  loading={mutation.busyId === `rm-${job.id}`}
                  onPress={() => mutation.run(`rm-${job.id}`, `/admin/jobs/${job.id}`, { status: 'removed' })}
                  style={styles.smallButton}
                />
              </View>
            )}
          </View>
        </View>
      ))}
    </Card>
  );
}

/* ───────────────────────────────────────────────────────────── analytics */

function AnalyticsPanel() {
  const [period, setPeriod] = useState<'Last 7 days' | 'Last 30 days'>('Last 7 days');
  const queryKey = period === 'Last 7 days' ? '7d' : '30d';
  const { data, loading, error, reload } = useQuery<Analytics>(
    `/admin/analytics?period=${queryKey}`,
    [queryKey],
  );
  const { isWide } = useBreakpoint();

  return (
    <>
      <ChipGroup
        label="Period"
        options={['Last 7 days', 'Last 30 days']}
        value={period}
        onChange={(v) => setPeriod(v as 'Last 7 days' | 'Last 30 days')}
      />

      {loading && <Loading />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && data && (
        <>
          <View style={styles.kpiGrid}>
            {data.kpis.map((kpi) => (
              <View key={kpi.label} style={[styles.kpi, isWide && styles.kpiWide]}>
                <Text style={styles.kpiLabel}>{kpi.label}</Text>
                <Text style={styles.kpiValue}>{kpi.value}</Text>
                <Text style={styles.kpiCaption}>{kpi.caption}</Text>
              </View>
            ))}
          </View>

          <Card title={`Completed shifts · ${data.period.toLowerCase()}`}>
            <Chart points={data.completions} />
          </Card>

          <Card title="Where the work happens">
            {data.workMix.map((row) => (
              <View key={row.label} style={styles.mixRow}>
                <View style={styles.mixHeader}>
                  <Text style={styles.rowTitle}>{row.label}</Text>
                  <Text style={styles.rowMeta}>{row.share}%</Text>
                </View>
                <View style={styles.mixTrack}>
                  <View style={[styles.mixFill, { width: `${Math.min(row.share, 100)}%` }]} />
                </View>
              </View>
            ))}
          </Card>

          <Text style={styles.footnote}>
            Figures are computed from the marketplace database in this environment.
          </Text>
        </>
      )}
    </>
  );
}

function Chart({ points }: { points: { day: string; total: number }[] }) {
  if (points.length === 0) {
    return <Text style={styles.rowMeta}>No completed shifts in this period yet.</Text>;
  }

  const peak = Math.max(...points.map((p) => p.total), 1);
  const showEvery = points.length > 14 ? Math.ceil(points.length / 10) : 1;

  return (
    <View style={styles.chart}>
      {points.map((point, i) => (
        <View key={point.day} style={styles.chartColumn}>
          <View
            style={[
              styles.chartBar,
              { height: Math.max(Math.round((point.total / peak) * 104), 2) },
              point.total === peak && styles.chartBarPeak,
            ]}
          />
          <Text style={styles.chartLabel} numberOfLines={1}>
            {i % showEvery === 0 ? point.day.slice(8) : ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

/* ──────────────────────────────────────────────────────────────── styles */

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: space.xl, gap: space.lg },
  split: { flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' },
  splitList: { flex: 1, gap: space.lg },
  splitDetail: { flex: 1, gap: space.lg },
  heading: { ...t.h2, color: color.textPrimary },
  blurb: { ...t.caption, color: color.textSecondary, marginTop: -space.md },

  card: {
    backgroundColor: color.surface, borderRadius: radius.lg,
    borderWidth: 1, borderColor: color.border, padding: space.lg,
  },
  cardTitle: { ...t.title, fontSize: 16, color: color.textPrimary, marginBottom: space.md },

  listRow: {
    flexDirection: 'row', alignItems: 'center', gap: space.md,
    paddingVertical: space.md, borderTopWidth: 1, borderTopColor: color.border,
  },
  listRowActive: { backgroundColor: '#F7F9FC' },
  rowTitle: { ...t.label, color: color.textPrimary, textTransform: 'capitalize' },
  rowMeta: { ...t.caption, color: color.textSecondary, marginTop: 2, textTransform: 'capitalize' },
  meta: { ...t.caption, color: color.textSecondary, marginTop: space.xs },

  actionButton: { marginTop: space.lg },
  stackedButton: { marginTop: space.sm },
  smallButton: { width: 110, minHeight: 36 },

  sectionLabel: { ...t.overline, color: color.textTertiary, marginTop: space.lg, marginBottom: space.sm },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.xs },
  checkText: { ...t.caption, color: color.success, fontWeight: '600' },
  checkTextOff: { color: color.textSecondary, fontWeight: '400' },

  quote: {
    ...t.body, color: color.textPrimary, fontStyle: 'italic',
    marginTop: space.md, marginBottom: space.sm,
  },

  timelineRow: { flexDirection: 'row', gap: space.md, marginBottom: space.xs },
  timelineTime: { ...t.caption, color: color.textTertiary, width: 56, fontWeight: '700' },
  timelineEvent: { ...t.caption, color: color.textSecondary, flex: 1 },

  navyCard: { backgroundColor: color.navy, borderRadius: radius.lg, padding: space.lg },
  navyTitle: { ...t.title, fontSize: 16, color: color.textOnNavy },
  navyBody: { ...t.caption, color: color.textOnNavyMuted, marginTop: space.xs },

  moderationRow: {
    flexDirection: 'row', alignItems: 'center', gap: space.md,
    paddingVertical: space.md, borderTopWidth: 1, borderTopColor: color.border,
  },
  moderationActions: { alignItems: 'flex-end', gap: space.sm },
  moderationButtons: { flexDirection: 'row', gap: space.sm },

  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  kpi: {
    flexGrow: 1, flexBasis: '45%', backgroundColor: color.surface, borderRadius: radius.md,
    borderWidth: 1, borderColor: color.border, padding: space.lg,
  },
  kpiWide: { flexBasis: '22%' },
  kpiLabel: { ...t.caption, color: color.textSecondary },
  kpiValue: { ...t.h3, fontSize: 25, color: color.textPrimary, marginTop: space.xs },
  kpiCaption: { ...t.caption, fontSize: 11, color: color.textTertiary, marginTop: 2 },

  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 140 },
  chartColumn: { flex: 1, alignItems: 'center', gap: space.xs },
  chartBar: { width: '100%', backgroundColor: color.navy, borderRadius: 3 },
  chartBarPeak: { backgroundColor: color.orange },
  chartLabel: { ...t.caption, fontSize: 9, color: color.textSecondary },

  mixRow: { marginBottom: space.md },
  mixHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.xs },
  mixTrack: { height: 6, backgroundColor: color.border, borderRadius: radius.pill },
  mixFill: { height: 6, backgroundColor: color.orange, borderRadius: radius.pill },

  footnote: { ...t.caption, fontSize: 11, color: color.textSecondary },
  error: { ...t.caption, color: color.danger, marginTop: space.md },
  errorOnNavy: { ...t.caption, color: '#FFB4AD', marginTop: space.md },
});
