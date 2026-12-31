import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
import { color, space, type as t } from '../theme/tokens';

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator color={color.orange} size="large" />
      <Text style={styles.body}>{label}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>That didn’t load.</Text>
      <Text style={styles.body}>{message}</Text>
      {onRetry && <Button label="Try again" variant="secondary" onPress={onRetry} style={styles.cta} />}
    </View>
  );
}

export function EmptyState({
  title, body, actionLabel, onAction,
}: { title: string; body?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>{title}</Text>
      {!!body && <Text style={styles.body}>{body}</Text>}
      {actionLabel && onAction && (
        <Button label={actionLabel} variant="secondary" onPress={onAction} style={styles.cta} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', padding: space['3xl'], gap: space.sm },
  title: { ...t.title, color: color.textPrimary, textAlign: 'center' },
  body: { ...t.body, color: color.textSecondary, textAlign: 'center', maxWidth: 420 },
  cta: { marginTop: space.lg, maxWidth: 220 },
});
