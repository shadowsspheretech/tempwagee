import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Check, ErrorState, Loading, Shell, StatusPill } from '../components';
import { useRequireAuth } from '../hooks/useRequireAuth';
import { useQuery } from '../hooks/useQuery';
import { STATUS_LABEL, type Business } from '../lib/api';
import { color, radius, space, type as t } from '../theme/tokens';

export default function VerifyBusiness() {
  const router = useRouter();
  const allowed = useRequireAuth('employer');
  const { data, loading, error, reload } = useQuery<{ business: Business | null }>(
    allowed ? '/employer/business' : null,
  );

  if (!allowed) return null;

  return (
    <Shell title="Verify your business" backTo="/employer" scroll={false} contentWidth={640}>

      {loading && <Loading label="Checking your verification…" />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.heading}>Build trust.{'\n'}Hire confidently.</Text>

          {data?.business ? (
            <>
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.businessName}>{data.business.name}</Text>
                  <StatusPill label={STATUS_LABEL[data.business.verificationStatus]} />
                </View>
                <Text style={styles.meta}>
                  {data.business.category}
                  {data.business.area ? ` · ${data.business.area}` : ''} · {data.business.city}
                </Text>

                <Text style={styles.sectionLabel}>BUSINESS CHECKLIST</Text>
                {data.business.checklist.map((item) => (
                  <View key={item.label} style={styles.row}>
                    <Check size={16} stroke={item.done ? color.success : color.border} />
                    <Text style={[styles.rowText, !item.done && styles.rowTextOff]}>
                      {item.label}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionLabel}>BUSINESS DOCUMENT</Text>
              <View style={styles.documentBox}>
                <Text style={styles.documentName}>
                  {data.business.document || 'No document uploaded'}
                </Text>
              </View>

              <Text style={styles.description}>
                {data.business.verificationStatus === 'approved'
                  ? 'Your business is verified. Your listings go live as soon as you post them.'
                  : 'An operations admin reviews every business before it receives a verified badge. You can post work in the meantime — it goes live once you are approved.'}
              </Text>
            </>
          ) : (
            <Text style={styles.description}>
              We could not find your business details. Add them to continue.
            </Text>
          )}

          <Button label="Go to employer dashboard" onPress={() => router.replace('/employer')} />
        </ScrollView>
      )}
    </Shell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: space.xl, paddingTop: space['2xl'], paddingBottom: space['3xl'],
    maxWidth: 620, width: '100%', alignSelf: 'center',
  },
  heading: { ...t.h1, color: color.textPrimary, marginBottom: space.xl },
  card: {
    backgroundColor: color.surface, borderRadius: radius.xl,
    borderWidth: 1, borderColor: color.border, padding: space.lg, marginBottom: space.xl,
  },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: space.md,
  },
  businessName: { ...t.title, color: color.textPrimary, flexShrink: 1 },
  meta: { ...t.caption, color: color.textSecondary, marginTop: space.xs },
  sectionLabel: { ...t.overline, color: color.textTertiary, marginTop: space.lg, marginBottom: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.xs },
  rowText: { ...t.label, color: color.success },
  rowTextOff: { color: color.textSecondary, fontWeight: '400' },
  documentBox: {
    minHeight: 48, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border,
    borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
  },
  documentName: { ...t.label, color: color.textTertiary },
  description: {
    ...t.caption, color: color.textSecondary, lineHeight: 18,
    marginTop: space.lg, marginBottom: space.lg,
  },
});
