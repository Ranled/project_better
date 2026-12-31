import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { formatShortDate, type DailyBetterScore } from '@project-better/core';
import { useAppTheme } from '../context/ThemeContext';

interface ScoreTrendChartProps {
  points: DailyBetterScore[];
  height?: number;
}

export function ScoreTrendChart({ points, height = 136 }: ScoreTrendChartProps) {
  const { colors } = useAppTheme();
  const width = 310;
  const padLeft = 24;
  const padRight = 10;
  const padTop = 12;
  const padBottom = 18;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const coords = points.map((p, idx) => {
    const x =
      points.length > 1
        ? padLeft + (idx / (points.length - 1)) * innerW
        : padLeft + innerW / 2;
    const y = padTop + innerH - (Math.max(0, Math.min(100, p.totalScore)) / 100) * innerH;
    return { x, y, score: p.totalScore, date: p.date, isRestDay: p.isRestDay };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath =
    first && last
      ? `${linePath} L ${last.x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${first.x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const firstDate = points[0]?.date;
  const midDate = points[Math.floor(points.length / 2)]?.date;
  const lastDate = points[points.length - 1]?.date;

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="pbScoreGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.accent} stopOpacity="0.28" />
            <Stop offset="100%" stopColor={colors.accent} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>

        {[0, 50, 100].map((tick) => {
          const y = padTop + innerH - (tick / 100) * innerH;
          return (
            <Line
              key={tick}
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke={colors.border}
              strokeWidth={1}
              strokeDasharray={tick === 0 ? undefined : '3 4'}
            />
          );
        })}

        {areaPath ? <Path d={areaPath} fill="url(#pbScoreGrad)" /> : null}
        {linePath ? (
          <Path
            d={linePath}
            fill="none"
            stroke={colors.accent}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {coords.map((c) => (
          <Circle
            key={c.date}
            cx={c.x}
            cy={c.y}
            r={c.score > 0 ? 3.2 : 2}
            fill={c.isRestDay ? colors.rest : c.score > 0 ? colors.accent : colors.borderStrong}
            stroke={colors.surface}
            strokeWidth={1.2}
          />
        ))}
      </Svg>

      <View style={styles.axisRow}>
        <Text style={[styles.axisLabel, { color: colors.textMuted }]}>
          {firstDate ? formatShortDate(firstDate) : ''}
        </Text>
        <Text style={[styles.axisLabel, { color: colors.textMuted }]}>
          {midDate ? formatShortDate(midDate) : ''}
        </Text>
        <Text style={[styles.axisLabel, { color: colors.textMuted }]}>
          {lastDate ? formatShortDate(lastDate) : ''}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 18,
    paddingRight: 4,
    marginTop: 2,
  },
  axisLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
});
