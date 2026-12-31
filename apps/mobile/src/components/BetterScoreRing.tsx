import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { DailyBetterScore } from '@project-better/core';
import { useAppTheme } from '../context/ThemeContext';

interface BetterScoreRingProps {
  score: DailyBetterScore;
  size?: number;
}

export function BetterScoreRing({ score, size = 112 }: BetterScoreRingProps) {
  const { colors, fonts } = useAppTheme();
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score.totalScore));
  const strokeDashoffset = circumference * (1 - clamped / 100);
  const ringColor = score.isRestDay ? colors.rest : clamped >= 80 ? colors.accent : colors.amber;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceMuted}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          fill="none"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.center}>
        <Text
          style={[
            styles.scoreNumber,
            {
              color: colors.text,
              fontFamily: fonts.serif,
            },
          ]}
        >
          {clamped}
        </Text>
        <Text style={[styles.scoreLabel, { color: colors.textMuted }]}>
          {score.isRestDay ? 'REST GRACE' : 'BETTER'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontSize: 30,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    lineHeight: 34,
  },
  scoreLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginTop: 2,
  },
});
