import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { color, radius, space, type as t, MIN_TAP } from '../theme/tokens';

type Props = TextInputProps & {
  label: string;
  error?: string;
};

export function Field({ label, error, style, ...inputProps }: Props) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        placeholderTextColor={color.placeholder}
        style={[styles.input, !!error && styles.inputError, style]}
      />
      {!!error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { width: '100%', marginBottom: space.lg },
  label: { ...t.label, color: color.textTertiary, marginBottom: space.sm },
  input: {
    width: '100%',
    minHeight: MIN_TAP + 4,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    ...t.bodyStrong,
    color: color.textPrimary,
  },
  inputError: { borderColor: color.danger },
  error: { ...t.caption, color: color.danger, marginTop: space.xs },
});
