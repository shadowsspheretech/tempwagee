/**
 * Real 4-digit OTP entry.
 *
 * The previous screen rendered a hardcoded ['2','4','6','8'] array as plain
 * <View>s — it looked like an input but accepted nothing. This uses one hidden
 * TextInput behind styled boxes, which is the pattern that behaves correctly
 * with SMS autofill and hardware keyboards on both platforms.
 */

import React, { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { color, radius, space, type as t } from '../theme/tokens';

type Props = {
  length?: number;
  value: string;
  onChange: (next: string) => void;
  autoFocus?: boolean;
};

export function OtpInput({ length = 4, value, onChange, autoFocus = true }: Props) {
  // RN 0.88 types TextInput instances as _TextInputInstance; derive it from the component.
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  const digits = Array.from({ length }, (_, i) => value[i] ?? '');
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      accessibilityRole="none"
      style={styles.row}
    >
      {digits.map((digit, i) => {
        const isActive = focused && i === activeIndex;
        return (
          <View key={i} style={[styles.box, isActive && styles.boxActive]}>
            <Text style={styles.digit}>{digit}</Text>
          </View>
        );
      })}

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        maxLength={length}
        autoFocus={autoFocus}
        accessibilityLabel={`${length}-digit verification code`}
        style={styles.hiddenInput}
        caretHidden
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md },
  box: {
    flex: 1,
    height: 62,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderColor: color.orange },
  digit: { ...t.h3, color: color.textPrimary },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: '100%',
    height: '100%',
  },
});
