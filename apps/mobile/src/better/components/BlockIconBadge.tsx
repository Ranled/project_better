import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BETTER_COLORS } from '../theme';
import type { BlockIcon } from '../types';

export const BLOCK_ICON_OPTIONS: Array<{
  key: BlockIcon;
  label: string;
  ionicon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'sun', label: 'Morning', ionicon: 'sunny' },
  { key: 'fitness', label: 'Workout', ionicon: 'barbell' },
  { key: 'laptop', label: 'Focus', ionicon: 'laptop' },
  { key: 'book', label: 'Study', ionicon: 'book' },
  { key: 'restaurant', label: 'Meal', ionicon: 'restaurant' },
  { key: 'walk', label: 'Walk', ionicon: 'walk' },
  { key: 'water', label: 'Hydrate', ionicon: 'water' },
  { key: 'sparkles', label: 'Energy', ionicon: 'flash' },
  { key: 'moon', label: 'Evening', ionicon: 'moon' },
];

export function getIoniconName(icon: BlockIcon): keyof typeof Ionicons.glyphMap {
  return BLOCK_ICON_OPTIONS.find((item) => item.key === icon)?.ionicon ?? 'flash';
}

interface BlockIconBadgeProps {
  icon: BlockIcon;
  tone?: 'light' | 'dark' | 'completed';
  size?: number;
}

export function BlockIconBadge({
  icon,
  tone = 'light',
  size = 44,
}: BlockIconBadgeProps) {
  const iconName = getIoniconName(icon);
  const bg =
    tone === 'dark'
      ? 'rgba(255, 255, 255, 0.13)'
      : tone === 'completed'
      ? BETTER_COLORS.surfaceTint
      : BETTER_COLORS.surfaceSoft;

  const fg =
    tone === 'dark'
      ? BETTER_COLORS.yellow
      : tone === 'completed'
      ? BETTER_COLORS.cobalt
      : BETTER_COLORS.navy;

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.34),
          backgroundColor: bg,
        },
      ]}
    >
      <Ionicons name={iconName} size={Math.round(size * 0.46)} color={fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
