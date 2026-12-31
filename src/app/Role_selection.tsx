import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ArrowRight, ArrowUpRight, Button, ScreenHeader } from '../components';
import { color, radius, space, type as t, HIT_SLOP } from '../theme/tokens';

export default function RoleSelection() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Choose your path" backTo="/Onboarding" />

      <View style={styles.content}>
        <Text style={styles.mainTitle}>What brings{'\n'}you here?</Text>
        <Text style={styles.subtitle}>One community. Two ways to grow.</Text>

        <Pressable
          onPress={() => router.push('/job_seeker_registration')}
          accessibilityRole="button"
          accessibilityLabel="I want to work — discover local jobs"
          style={({ pressed }) => [styles.card, styles.workerCard, pressed && styles.pressed]}
        >
          <Text style={styles.workerLabel}>01 / FOR JOB SEEKERS</Text>
          <View style={styles.cardTitleRow}>
            <Text style={styles.workerTitle}>I want to work</Text>
            <ArrowRight stroke={color.textOnNavy} />
          </View>
          <Text style={styles.workerDescription}>
            Discover local jobs and earn on your schedule.
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/employer_registration')}
          accessibilityRole="button"
          accessibilityLabel="I want to hire — find reliable people"
          style={({ pressed }) => [styles.card, styles.employerCard, pressed && styles.pressed]}
        >
          <Text style={styles.employerLabel}>02 / FOR EMPLOYERS</Text>
          <View style={styles.cardTitleRow}>
            <Text style={styles.employerTitle}>I want to hire</Text>
            <ArrowRight stroke={color.textPrimary} />
          </View>
          <Text style={styles.employerDescription}>
            Find reliable people, right when you need them.
          </Text>
        </Pressable>

        <Button
          label="Already a member? Log in"
          variant="secondary"
          onPress={() => router.push('/login')}
        />

        <Pressable
          onPress={() => router.push('/login')}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel="Admin workspace sign in"
          style={styles.adminButton}
        >
          <Text style={styles.adminText}>Admin workspace</Text>
          <ArrowUpRight />
        </Pressable>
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
  mainTitle: { ...t.h1, color: color.textPrimary },
  subtitle: { ...t.body, color: color.textTertiary, marginTop: space.md, marginBottom: space.xl },
  card: { borderRadius: radius.xl, padding: space.lg, marginBottom: space.lg },
  pressed: { opacity: 0.9 },
  cardTitleRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: space.sm, marginBottom: space.sm,
  },
  workerCard: { backgroundColor: color.navy },
  workerLabel: { ...t.overline, color: color.orange, marginBottom: space.md },
  workerTitle: { ...t.h3, color: color.textOnNavy },
  workerDescription: { ...t.caption, color: '#E5EAF0', lineHeight: 19 },
  employerCard: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
  employerLabel: { ...t.overline, color: color.textTertiary, marginBottom: space.md },
  employerTitle: { ...t.h3, color: color.textPrimary },
  employerDescription: { ...t.caption, color: color.textTertiary, lineHeight: 19 },
  adminButton: {
    flexDirection: 'row', alignItems: 'center', gap: space.xs,
    alignSelf: 'flex-start', paddingVertical: space.md,
  },
  adminText: { ...t.caption, fontWeight: '600', color: color.textTertiary },
});
