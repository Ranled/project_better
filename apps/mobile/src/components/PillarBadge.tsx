import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { PillarIcon } from '@project-better/core';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

const ICON_MAP: Record<PillarIcon, FeatherName> = {
  'heart-pulse': 'activity',
  brain: 'cpu',
  briefcase: 'briefcase',
  users: 'users',
  compass: 'compass',
  sparkles: 'star',
  'book-open': 'book-open',
  flame: 'zap',
};

export function getPillarFeatherIcon(icon: PillarIcon): FeatherName {
  return ICON_MAP[icon] ?? 'compass';
}

interface PillarBadgeProps {
  name: string;
  color: string;
  icon: PillarIcon;
  compact?: boolean;
}

export function PillarBadge({ name, color, icon, compact = false }: PillarBadgeProps) {
  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        { backgroundColor: `${color}1C`, borderColor: `${color}38` },
      ]}
    >
      <Feather name={getPillarFeatherIcon(icon)} size={compact ? 11 : 13} color={color} />
      <Text style={[styles.label, compact && styles.labelCompact, { color }]} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeCompact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  labelCompact: {
    fontSize: 11,
  },
});
