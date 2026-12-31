import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft } from './Icon';
import { color, space, type as t, HIT_SLOP, MIN_TAP } from '../theme/tokens';

type Props = {
  title: string;
  /** Where Back goes. Omit to pop the stack (correct default). */
  backTo?: string;
  onBack?: () => void;
};

export function ScreenHeader({ title, backTo, onBack }: Props) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) return onBack();
    if (backTo) return router.replace(backTo as never);
    if (router.canGoBack()) return router.back();
    router.replace('/splash_screen');
  };

  return (
    <View style={styles.header}>
      <Pressable
        onPress={handleBack}
        hitSlop={HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={styles.backButton}
      >
        <ChevronLeft />
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 56,
    backgroundColor: color.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    gap: space.sm,
  },
  backButton: {
    width: MIN_TAP,
    height: MIN_TAP,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  title: { ...t.title, color: color.textPrimary, flex: 1 },
});
