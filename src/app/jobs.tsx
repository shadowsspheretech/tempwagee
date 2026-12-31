import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  Button, ChipGroup, EmptyState, ErrorState, JobCard, Loading, Shell,
} from '../components';
import { useAuth } from '../store/auth';
import { useQuery } from '../hooks/useQuery';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { useRequireAuth } from '../hooks/useRequireAuth';
import type { Job } from '../lib/api';
import { color, radius, space, type as t, HIT_SLOP } from '../theme/tokens';

const DURATIONS = ['All durations', 'One-day', 'Short-term', 'One-month'] as const;
const DISTANCES = ['Any distance', 'Within 5 km', 'Within 10 km'] as const;
const PAY = ['Any pay', '₹500+ / day', '₹800+ / day', '₹1,000+ / day'] as const;

const DISTANCE_VALUE: Record<string, number | null> = {
  'Any distance': null, 'Within 5 km': 5, 'Within 10 km': 10,
};
const PAY_VALUE: Record<string, number | null> = {
  'Any pay': null, '₹500+ / day': 500, '₹800+ / day': 800, '₹1,000+ / day': 1000,
};

export default function JobsScreen() {
  const router = useRouter();
  const allowed = useRequireAuth('worker');
  const { user } = useAuth();
  const { columns, isWide } = useBreakpoint();

  const [duration, setDuration] = useState<string>('All durations');
  const [distance, setDistance] = useState<string>('Any distance');
  const [pay, setPay] = useState<string>('Any pay');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (duration !== 'All durations') params.set('duration', duration);
    const maxDistance = DISTANCE_VALUE[distance];
    if (maxDistance) params.set('maxDistance', String(maxDistance));
    const minPay = PAY_VALUE[pay];
    if (minPay) params.set('minPay', String(minPay));
    const qs = params.toString();
    return `/jobs${qs ? `?${qs}` : ''}`;
  }, [duration, distance, pay]);

  const { data, loading, error, reload } = useQuery<{ jobs: Job[] }>(allowed ? query : null);

  if (!allowed) return null;

  const jobs = data?.jobs ?? [];
  const activeFilters =
    (duration !== 'All durations' ? 1 : 0) +
    (distance !== 'Any distance' ? 1 : 0) +
    (pay !== 'Any pay' ? 1 : 0);

  const resetFilters = () => {
    setDuration('All durations');
    setDistance('Any distance');
    setPay('Any pay');
  };

  const showFilters = isWide || filtersOpen;

  return (
    <Shell title="Find work" contentWidth={1040}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text style={styles.greeting}>
            {user?.name ? `Hi ${user.name.split(' ')[0]}` : 'Opportunities'}
          </Text>
          <Text style={styles.subGreeting}>
            {user?.city ? `Work near ${user.city}` : 'Work near you'}
          </Text>
        </View>

        {!isWide && (
          <Pressable
            onPress={() => setFiltersOpen((v) => !v)}
            hitSlop={HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel={filtersOpen ? 'Hide filters' : 'Show filters'}
            style={styles.filterToggle}
          >
            <Text style={styles.filterToggleText}>
              Filters{activeFilters ? ` · ${activeFilters}` : ''}
            </Text>
          </Pressable>
        )}
      </View>

      {showFilters && (
        <View style={[styles.filterPanel, isWide && styles.filterPanelWide]}>
          <View style={isWide ? styles.filterRow : undefined}>
            <View style={styles.flex}>
              <ChipGroup label="Duration" options={DURATIONS} value={duration}
                onChange={(v) => setDuration(v as string)} />
            </View>
            <View style={styles.flex}>
              <ChipGroup label="Distance" options={DISTANCES} value={distance}
                onChange={(v) => setDistance(v as string)} />
            </View>
            <View style={styles.flex}>
              <ChipGroup label="Pay" options={PAY} value={pay}
                onChange={(v) => setPay(v as string)} />
            </View>
          </View>

          <View style={[styles.filterActions, !isWide && styles.filterActionsStacked]}>
            {!isWide && (
              <Button label="Show matching jobs" onPress={() => setFiltersOpen(false)} />
            )}
            <Button
              label="Reset filters" variant="secondary"
              onPress={resetFilters} style={isWide ? styles.resetWide : undefined}
            />
          </View>
        </View>
      )}

      {loading && <Loading label="Finding work near you…" />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && (
        <View style={styles.results}>
          <Text style={styles.count}>
            {jobs.length} {jobs.length === 1 ? 'opportunity' : 'opportunities'}
          </Text>

          {jobs.length === 0 ? (
            <EmptyState
              title="Nothing matches those filters."
              body="Widen the distance or pay range to see more work."
              actionLabel="Reset filters"
              onAction={resetFilters}
            />
          ) : (
            <View style={styles.grid}>
              {jobs.map((job) => (
                <View
                  key={job.id}
                  style={[styles.gridItem, { width: columns === 1 ? '100%' : `${100 / columns}%` }]}
                >
                  <JobCard job={job} onPress={() => router.push(`/job/${job.id}` as never)} />
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </Shell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: space.md,
    paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.md,
  },
  greeting: { ...t.h3, color: color.textPrimary },
  subGreeting: { ...t.caption, color: color.textSecondary, marginTop: 2 },
  filterToggle: {
    minHeight: 40, paddingHorizontal: space.lg, justifyContent: 'center',
    borderRadius: radius.pill, borderWidth: 1, borderColor: color.border,
    backgroundColor: color.surface,
  },
  filterToggleText: { ...t.label, color: color.textPrimary },
  filterPanel: {
    backgroundColor: color.surface, paddingHorizontal: space.xl,
    paddingTop: space.lg, borderTopWidth: 1, borderTopColor: color.border,
  },
  filterPanelWide: {
    borderWidth: 1, borderColor: color.border, borderRadius: radius.lg,
    marginHorizontal: space.xl, paddingBottom: space.xs,
  },
  filterRow: { flexDirection: 'row', gap: space.xl },
  filterActions: { flexDirection: 'row', gap: space.md, paddingBottom: space.lg },
  filterActionsStacked: { flexDirection: 'column' },
  resetWide: { width: 180 },
  results: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space['3xl'] },
  count: { ...t.caption, color: color.textSecondary, marginBottom: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.sm },
  gridItem: { padding: space.sm },
});
