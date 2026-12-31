import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { color, radius, space, type as t } from '../theme/tokens';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const TONE_BY_STATUS: Record<string, Tone> = {
  Active: 'success',
  Approved: 'success',
  Resolved: 'success',
  Suspended: 'danger',
  Escalated: 'danger',
  High: 'danger',
  Open: 'info',
  'Under review': 'info',
  'Pending review': 'warning',
  'Needs document': 'warning',
  'Needs review': 'warning',
  'Awaiting evidence': 'warning',
  Medium: 'warning',
  Low: 'neutral',
};

export function StatusPill({ label }: { label: string }) {
  const tone = TONE_BY_STATUS[label] ?? 'neutral';
  return (
    <View style={[styles.pill, toneBg[tone]]}>
      <Text style={[styles.text, toneText[tone]]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  text: { ...t.caption, fontSize: 11, fontWeight: '700' },
});

const toneBg = StyleSheet.create({
  neutral: { backgroundColor: '#EEF0F3' },
  success: { backgroundColor: '#E4F2EC' },
  warning: { backgroundColor: '#FDF0DC' },
  danger: { backgroundColor: '#FBE7E5' },
  info: { backgroundColor: '#E6EEF8' },
});

const toneText = StyleSheet.create({
  neutral: { color: color.textTertiary },
  success: { color: color.success },
  warning: { color: color.warning },
  danger: { color: color.danger },
  info: { color: color.info },
});
