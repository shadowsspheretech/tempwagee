/**
 * Vector icons via react-native-svg (already a project dependency).
 *
 * Replaces the text characters the screens used as icons (‹ → ✓ ↗), which
 * rendered at different baselines on iOS vs Android and needed negative-margin
 * hacks to sit correctly.
 */

import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { color } from '../theme/tokens';

type IconProps = { size?: number; stroke?: string; strokeWidth?: number };

export function ChevronLeft({ size = 24, stroke = color.textPrimary, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 5L8 12l7 7"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ArrowRight({ size = 20, stroke = color.textPrimary, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 12h15m0 0l-6-6m6 6l-6 6"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function Check({ size = 18, stroke = color.success, strokeWidth = 2.5 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 12.5l5.5 5.5L20 7"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ArrowUpRight({ size = 14, stroke = color.textTertiary, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 17L17 7m0 0H8m9 0v9"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
