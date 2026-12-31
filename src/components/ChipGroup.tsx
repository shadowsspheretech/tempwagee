import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, radius, space, type as t } from '../theme/tokens';

type Props = {
  label: string;
  options: readonly string[];
  /** Selected value(s). Pass an array when multi. */
  value: string | string[];
  onChange: (next: string | string[]) => void;
  multi?: boolean;
};

export function ChipGroup({ label, options, value, onChange, multi = false }: Props) {
  const selected = Array.isArray(value) ? value : [value];

  const toggle = (option: string) => {
    if (!multi) return onChange(option);
    const next = selected.includes(option)
      ? selected.filter((v) => v !== option)
      : [...selected, option];
    onChange(next);
  };

  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {options.map((option) => {
          const isOn = selected.includes(option);
          return (
            <Pressable
              key={option}
              onPress={() => toggle(option)}
              accessibilityRole={multi ? 'checkbox' : 'radio'}
              accessibilityState={{ checked: isOn }}
              accessibilityLabel={option}
              style={({ pressed }) => [
                styles.chip,
                isOn && styles.chipOn,
                pressed && styles.chipPressed,
              ]}
            >
              <Text style={[styles.chipText, isOn && styles.chipTextOn]}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: space.xl },
  label: { ...t.label, color: color.textTertiary, marginBottom: space.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: 40,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.pill,
  },
  chipOn: { backgroundColor: color.navy, borderColor: color.navy },
  chipPressed: { opacity: 0.8 },
  chipText: { ...t.label, color: color.textTertiary },
  chipTextOn: { color: color.textOnNavy },
});
