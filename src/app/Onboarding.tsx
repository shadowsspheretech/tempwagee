import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button, ScreenHeader } from '../components';
import { useQuery } from '../hooks/useQuery';
import { formatPay, type Job } from '../lib/api';
import { color, radius, space, type as t } from '../theme/tokens';

export default function Onboarding() {
  const router = useRouter();
  // Public endpoint — shows a real listing rather than a mock one.
  const { data } = useQuery<{ jobs: Job[] }>('/jobs?duration=One-day');
  const featured = data?.jobs?.[0];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Welcome to TempWage" backTo="/splash_screen" />

      <View style={styles.content}>
        <Text style={styles.mainHeading}>Your next job.{'\n'}On your terms.</Text>
        <Text style={styles.subHeading}>
          A day, a few weeks, or a month.{'\n'}Find work that fits your life.
        </Text>

        <View style={styles.featureCard}>
          <Text style={styles.orangeLabel}>WORK NEAR YOU</Text>
          <Text style={styles.cardHeading}>Make today{'\n'}a payday.</Text>

          <View style={styles.jobDetails}>
            {featured ? (
              <>
                <Text style={styles.jobTitle}>
                  {featured.title} · {featured.startsOn}
                </Text>
                <Text style={styles.jobLocation}>
                  {featured.area}, {featured.city} · {featured.distanceKm} km
                </Text>
                <Text style={styles.jobSalary}>{formatPay(featured)}</Text>
              </>
            ) : (
              <>
                <Text style={styles.jobTitle}>Event crew · Tomorrow</Text>
                <Text style={styles.jobLocation}>Indiranagar, Bengaluru · 2.4 km</Text>
                <Text style={styles.jobSalary}>₹900 / day</Text>
              </>
            )}
          </View>

          <Text style={styles.cardFooter}>Flexible shifts · Local employers</Text>
        </View>

        <View style={styles.progressContainer} accessibilityLabel="Step 1 of 3">
          <Text style={styles.progressActive}>01</Text>
          <View style={styles.progressLine} />
          <Text style={styles.progressText}>02</Text>
          <View style={styles.progressLine} />
          <Text style={styles.progressText}>03</Text>
        </View>

        <Button label="Find my opportunity" onPress={() => router.push('/Role_selection')} />

        <Text style={styles.bottomCaption}>No long-term commitment. More possibilities.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: color.bg },
  content: {
    flex: 1, paddingHorizontal: space.xl, paddingTop: space['2xl'],
    maxWidth: 560, width: '100%', alignSelf: 'center',
  },
  mainHeading: { ...t.h1, color: color.textPrimary },
  subHeading: { ...t.body, color: color.textSecondary, marginTop: space.md, marginBottom: space.xl },
  featureCard: { backgroundColor: color.navyDeep, borderRadius: radius.lg, padding: space.lg },
  orangeLabel: { ...t.overline, color: color.orange },
  cardHeading: { ...t.h2, color: color.textOnNavy, marginTop: space.sm },
  jobDetails: {
    backgroundColor: color.surface, borderRadius: radius.lg,
    padding: space.lg, marginTop: space.md,
  },
  jobTitle: { ...t.label, color: color.textPrimary },
  jobLocation: { ...t.caption, color: color.textSecondary, marginTop: space.sm },
  jobSalary: { ...t.h3, color: color.textPrimary, marginTop: space.sm },
  cardFooter: { ...t.caption, color: color.textOnNavyMuted, marginTop: space.md },
  progressContainer: {
    flexDirection: 'row', alignItems: 'center',
    gap: space.md, marginVertical: space.xl,
  },
  progressActive: { ...t.caption, fontWeight: '800', color: color.textPrimary },
  progressText: { ...t.caption, fontWeight: '600', color: color.textSecondary },
  progressLine: { width: 28, height: 1, backgroundColor: color.textSecondary },
  bottomCaption: { ...t.caption, color: color.textSecondary, marginTop: space.lg },
});
