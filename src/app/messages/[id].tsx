import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { ErrorState, Loading, Shell } from '../../components';
import { useAuth } from '../../store/auth';
import { useQuery } from '../../hooks/useQuery';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { ApiError, type Conversation, type Message } from '../../lib/api';
import { color, radius, space, type as t, MIN_TAP } from '../../theme/tokens';

type ThreadResponse = { conversation: Conversation; messages: Message[] };

export default function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const allowed = useRequireAuth('worker', 'employer');
  const { user, api } = useAuth();
  // RN 0.88 types component instances separately from the component itself.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const { data, loading, error, reload } = useQuery<ThreadResponse>(
    allowed && id ? `/conversations/${id}/messages` : null,
  );

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  if (!allowed) return null;

  const handleSend = async () => {
    const body = draft.trim();
    if (!body) return;

    setSending(true);
    setSendError(null);
    try {
      await api(`/conversations/${id}/messages`, { method: 'POST', body: { body } });
      setDraft('');
      reload();
    } catch (e) {
      setSendError(e instanceof ApiError ? e.message : 'Could not send that message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Shell
      title={data?.conversation.counterpartName ?? 'Conversation'}
      backTo="/messages"
      scroll={false}
      contentWidth={820}
    >

      {loading && <Loading />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && data && (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Text style={styles.jobLabel}>{data.conversation.jobTitle}</Text>

          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.thread}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          >
            {data.messages.map((message) => {
              const mine = message.senderId === user?.id;
              return (
                <View
                  key={message.id}
                  style={[styles.bubbleRow, mine ? styles.rowMine : styles.rowTheirs]}
                >
                  <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                    <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>
                      {message.body}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {!!sendError && (
            <Text style={styles.error} accessibilityLiveRegion="polite">{sendError}</Text>
          )}

          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Write a message…"
              placeholderTextColor={color.placeholder}
              style={styles.input}
              multiline
              accessibilityLabel="Message"
              onSubmitEditing={handleSend}
            />
            <Pressable
              onPress={handleSend}
              disabled={sending || !draft.trim()}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              style={({ pressed }) => [
                styles.send,
                (sending || !draft.trim()) && styles.sendDisabled,
                pressed && styles.sendPressed,
              ]}
            >
              <Text style={styles.sendText}>Send</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
    </Shell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  jobLabel: {
    ...t.overline, color: color.textTertiary,
    paddingHorizontal: space.xl, paddingVertical: space.md,
  },
  thread: {
    paddingHorizontal: space.xl, paddingBottom: space.xl,
    gap: space.sm, maxWidth: 720, width: '100%', alignSelf: 'center',
  },
  bubbleRow: { flexDirection: 'row' },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '82%', borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: space.md },
  bubbleTheirs: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
  bubbleMine: { backgroundColor: color.navy },
  bubbleText: { ...t.body, color: color.textPrimary },
  bubbleTextMine: { color: color.textOnNavy },
  error: { ...t.caption, color: color.danger, paddingHorizontal: space.xl, paddingBottom: space.sm },
  composer: {
    flexDirection: 'row', alignItems: 'flex-end', gap: space.sm,
    padding: space.md, backgroundColor: color.surface,
    borderTopWidth: 1, borderTopColor: color.border,
  },
  input: {
    flex: 1, minHeight: MIN_TAP, maxHeight: 120,
    backgroundColor: color.bg, borderRadius: radius.md,
    borderWidth: 1, borderColor: color.border,
    paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.md,
    ...t.body, color: color.textPrimary,
  },
  send: {
    minHeight: MIN_TAP, paddingHorizontal: space.xl, justifyContent: 'center',
    backgroundColor: color.orange, borderRadius: radius.md,
  },
  sendDisabled: { opacity: 0.45 },
  sendPressed: { opacity: 0.85 },
  sendText: { ...t.label, fontWeight: '800', color: color.textOnOrange },
});
