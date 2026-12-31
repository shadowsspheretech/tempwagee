import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ArrowRight, ErrorState, Loading, Shell } from '../../components';
import { useQuery } from '../../hooks/useQuery';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import type { AdminStats } from '../../lib/api';
import { color, radius, space, type as t } from '../../theme/tokens';

const SECTIONS = [
  { key: 'users',        title: 'User management',     blurb: 'Manage access and keep the community accountable.' },
  { key: 'verification', title: 'Employer verification', blurb: 'Review business details before granting a verified badge.' },
  { key: 'reports',      title: 'Reports & safety',    blurb: 'Triage community reports and record the outcome.' },
  { key: 'disputes',     title: 'Dispute resolution',  blurb: 'Review evidence and keep both sides informed.' },
  { key: 'moderation',   title: 'Job moderation',      blurb: 'Keep opportunities clear, safe and relevant.' },
  { key: 'analytics',    title: 'Marketplace analytics', blurb: 'Turn marketplace signals into better decisions.' },
] as const;

export default function AdminHome() {
  const router = useRouter();
  const allowed = useRequireAuth('admin');
  const { isWide } = useBreakpoint();
  const { data, loading, error, reload } = useQuery<AdminStats>(allowed ? '/admin/stats' : null);

  if (!allowed) return null;

  const queueFor = (key: string) => {
    if (!data) return null;
    const map: Record<string, number | undefined> = {
      verification: data.queues.verification,
      reports: data.queues.reports,
      disputes: data.queues.disputes,
      moderation: data.queues.moderation,
      users: data.stats.allUsers,
    };
    const n = map[key];
    if (n === undefined) return null;
    const noun = key === 'users' ? 'users' : 'awaiting action';
    return `${n} ${noun}`;
  };

  return (
    <Shell title="Operations" contentWidth={1040}>
      <View style={styles.page}>
        <Text style={styles.title}>Keep the{'\n'}marketplace fair.</Text>
        <Text style={styles.subtitle}>Operations admin · Bengaluru</Text>

        {loading && <Loading />}
        {!loading && error && <ErrorState message={error} onRetry={reload} />}

        {!loading && !error && data && (
          <>
            <View style={styles.statGrid}>
              <Stat label="All users" value={data.stats.allUsers} caption="Workers and employers" />
              <Stat label="Active workers" value={data.stats.activeWorkers} caption="Able to apply" />
              <Stat label="Verified employers" value={data.stats.verifiedEmployers} caption="Business accounts" />
              <Stat label="Needs attention" value={data.stats.flagged} caption="Manual review" />
            </View>

            <View style={[styles.cardGrid, isWide && styles.cardGridWide]}>
              {SECTIONS.map((section) => (
                <Pressable
                  key={section.key}
                  onPress={() => router.push(`/admin/${section.key}` as never)}
                  accessibilityRole="button"
                  accessibilityLabel={section.title}
                  style={({ pressed }) => [
                    styles.card,
                    isWide && styles.cardWide,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle}>{section.title}</Text>
                    <ArrowRight size={18} stroke={color.textTertiary} />
                  </View>
                  <Text style={styles.cardBlurb}>{section.blurb}</Text>
                  {!!queueFor(section.key) && (
                    <Text style={styles.cardStat}>{queueFor(section.key)}</Text>
                  )}
                </Pressable>
              ))}
            </View>
          </>
        )}

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Trust starts with a careful review.</Text>
          <Text style={styles.noticeBody}>
            This workspace uses sample businesses and verification documents. No legal checks are
            performed and no funds move.
          </Text>
        </View>
      </View>
    </Shell>
  );
}

function Stat({ label, value, caption }: { label: string; value: number; caption: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value.toLocaleString('en-IN')}</Text>
      <Text style={styles.statCaption}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.xl, gap: space.md },
  title: { ...t.h1, color: color.textPrimary },
  subtitle: { ...t.caption, color: color.textSecondary, marginBottom: space.sm },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  stat: {
    flexGrow: 1, flexBasis: 150, backgroundColor: color.surface, borderRadius: radius.md,
    borderWidth: 1, borderColor: color.border, padding: space.lg,
  },
  statLabel: { ...t.caption, color: color.textSecondary },
  statValue: { ...t.h3, fontSize: 28, color: color.textPrimary, marginTop: space.xs },
  statCaption: { ...t.caption, fontSize: 11, color: color.textTertiary, marginTop: 2 },
  cardGrid: { gap: space.md, marginTop: space.sm },
  cardGridWide: { flexDirection: 'row', flexWrap: 'wrap' },
  card: {
    backgroundColor: color.surface, borderRadius: radius.lg,
    borderWidth: 1, borderColor: color.border, padding: space.lg,
  },
  cardWide: { flexGrow: 1, flexBasis: '30%' },
  pressed: { opacity: 0.9 },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: space.sm,
  },
  cardTitle: { ...t.title, fontSize: 17, color: color.textPrimary, flexShrink: 1 },
  cardBlurb: { ...t.caption, color: color.textSecondary, marginTop: space.xs, lineHeight: 18 },
  cardStat: { ...t.overline, color: color.orange, marginTop: space.md },
  notice: {
    backgroundColor: color.navy, borderRadius: radius.lg,
    padding: space.lg, marginTop: space.sm,
  },
  noticeTitle: { ...t.title, fontSize: 16, color: color.textOnNavy },
  noticeBody: { ...t.caption, color: color.textOnNavyMuted, marginTop: space.sm, lineHeight: 18 },
});
