import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { EmptyState, ErrorState, Loading, Shell } from '../../components';
import { useQuery } from '../../hooks/useQuery';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import type { Conversation } from '../../lib/api';
import { color, radius, space, type as t } from '../../theme/tokens';

export default function Messages() {
  const router = useRouter();
  const allowed = useRequireAuth('worker', 'employer');
  const { data, loading, error, reload } = useQuery<{ conversations: Conversation[] }>(
    allowed ? '/conversations' : null,
  );

  if (!allowed) return null;

  const conversations = data?.conversations ?? [];

  return (
    <Shell title="Messages" contentWidth={780}>
      <View style={styles.page}>
        <Text style={styles.heading}>Conversations</Text>

        {loading && <Loading />}
        {!loading && error && <ErrorState message={error} onRetry={reload} />}

        {!loading && !error && conversations.length === 0 && (
          <EmptyState
            title="No conversations yet."
            body="A thread opens automatically when a worker applies for a shift."
          />
        )}

        {!loading && !error && conversations.map((conversation) => (
          <Pressable
            key={conversation.id}
            onPress={() => router.push(`/messages/${conversation.id}` as never)}
            accessibilityRole="button"
            accessibilityLabel={`Conversation with ${conversation.counterpartName}`}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.name}>{conversation.counterpartName}</Text>
              <Text style={styles.job} numberOfLines={1}>{conversation.jobTitle}</Text>
            </View>
            <Text style={styles.preview} numberOfLines={2}>
              {conversation.lastMessage ?? 'No messages yet.'}
            </Text>
          </Pressable>
        ))}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.xl, gap: space.md },
  heading: { ...t.h2, color: color.textPrimary, marginBottom: space.sm },
  card: {
    backgroundColor: color.surface, borderRadius: radius.lg,
    borderWidth: 1, borderColor: color.border, padding: space.lg,
  },
  pressed: { opacity: 0.9 },
  cardHeader: {
    flexDirection: 'row', alignItems: 'baseline',
    justifyContent: 'space-between', gap: space.md,
  },
  name: { ...t.title, fontSize: 16, color: color.textPrimary },
  job: { ...t.caption, color: color.textSecondary, flexShrink: 1, textAlign: 'right' },
  preview: { ...t.body, color: color.textTertiary, marginTop: space.sm },
});
