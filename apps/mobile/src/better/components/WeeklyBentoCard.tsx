import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { BETTER_COLORS, BETTER_SHADOWS } from '../theme';
import type { StreakStats } from '../types';
import { GlossyNavyCard } from './GlossyNavyCard';
import { PressableScale } from './PressableScale';

interface WeeklyBentoCardProps {
  stats: StreakStats;
  selectedDateKey: string;
  onSelectDate: (dateKey: string) => void;
}

/**
 * Signature stats container blending Reference Screen 1's Bento ("73% Spending" + mini bars)
 * and Reference Screen 2's Mon–Sun floating rounded vertical pill bar chart.
 */
export function WeeklyBentoCard({
  stats,
  selectedDateKey,
  onSelectDate,
}: WeeklyBentoCardProps) {
  const ringSize = 62;
  const strokeWidth = 7;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(100, stats.weeklyAvgPct)) / 100);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Weekly Consistency</Text>
        <View style={styles.badge}>
          <View style={styles.badgeDot} />
          <Text style={styles.badgeText}>Mon – Sun</Text>
        </View>
      </View>

      {/* Top Bento Row (exact visual rhythm of Reference Screen 1 bottom card) */}
      <View style={styles.bentoRow}>
        <GlossyNavyCard variant="navy" borderRadius={22} style={styles.heroBentoTile}>
          <View style={styles.heroBentoInner}>
            <View style={styles.ringWrap}>
              <Svg width={ringSize} height={ringSize}>
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke={BETTER_COLORS.yellow}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  rotation="-90"
                  origin={`${ringSize / 2}, ${ringSize / 2}`}
                  fill="none"
                />
              </Svg>
              <View style={styles.ringCenterDot} />
            </View>
            <View style={styles.heroBentoCopy}>
              <Text style={styles.heroPct}>{stats.weeklyAvgPct}%</Text>
              <Text style={styles.heroLabel}>Weekly avg</Text>
              <Text style={styles.heroSub}>Best {stats.bestStreak}d streak</Text>
            </View>
          </View>
        </GlossyNavyCard>

        <View style={styles.miniStatsTile}>
          <View style={styles.miniBarsRow}>
            {[0.45, 0.85, 0.62, 1.0, 0.55].map((h, i) => (
              <View
                key={i}
                style={[
                  styles.miniBar,
                  {
                    height: Math.round(28 * h),
                    backgroundColor:
                      i === 3 ? BETTER_COLORS.cobalt : BETTER_COLORS.navy,
                  },
                ]}
              />
            ))}
          </View>
          <Text style={styles.miniValue}>{stats.weeklyDoneTotal}</Text>
          <Text style={styles.miniLabel}>Done this wk</Text>
        </View>
      </View>

      {/* Reference Screen 2 Floating Rounded Pill Bar Chart */}
      <View style={styles.chartWrap}>
        {stats.weekDays.map((day) => {
          const isSelected = day.dateKey === selectedDateKey;
          const barHeight = day.isFuture
            ? 10
            : day.pct > 0
            ? Math.max(18, Math.round((day.pct / 100) * 86))
            : 12;

          const barColor = day.isToday
            ? BETTER_COLORS.cobalt
            : day.qualified
            ? BETTER_COLORS.navy
            : day.pct > 0
            ? '#7A96CC'
            : BETTER_COLORS.border;

          return (
            <PressableScale
              key={day.dateKey}
              onPress={() => onSelectDate(day.dateKey)}
              scaleTo={0.94}
              style={styles.barColumnWrap}
              contentStyle={styles.barColumn}
              accessibilityLabel={`${day.shortLabel}, ${day.pct}% completed`}
            >
              <View style={styles.barTrackArea}>
                {day.qualified && (
                  <View
                    style={[
                      styles.qualifiedDot,
                      isSelected && styles.qualifiedDotSelected,
                    ]}
                  />
                )}
                <View
                  style={[
                    styles.pillBar,
                    {
                      height: barHeight,
                      backgroundColor: barColor,
                      borderColor: isSelected ? BETTER_COLORS.yellow : 'transparent',
                      borderWidth: isSelected ? 2 : 0,
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.barDayLabel,
                  (day.isToday || isSelected) && styles.barDayLabelActive,
                ]}
              >
                {day.shortLabel}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: BETTER_COLORS.surface,
    borderRadius: 28,
    padding: 18,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
    ...BETTER_SHADOWS.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
    letterSpacing: -0.3,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: BETTER_COLORS.surfaceSoft,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BETTER_COLORS.cobalt,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: BETTER_COLORS.inkSecondary,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  heroBentoTile: {
    flex: 1.65,
    minHeight: 106,
    justifyContent: 'center',
  },
  heroBentoInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  ringWrap: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenterDot: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(253, 213, 30, 0.22)',
    borderWidth: 2,
    borderColor: BETTER_COLORS.yellow,
  },
  heroBentoCopy: {
    flex: 1,
  },
  heroPct: {
    fontSize: 28,
    fontWeight: '800',
    color: BETTER_COLORS.white,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: BETTER_COLORS.whiteSoft,
    marginTop: 1,
  },
  heroSub: {
    fontSize: 11,
    fontWeight: '600',
    color: BETTER_COLORS.yellow,
    marginTop: 3,
  },
  miniStatsTile: {
    flex: 1,
    backgroundColor: BETTER_COLORS.surfaceSoft,
    borderRadius: 22,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 30,
    marginBottom: 8,
  },
  miniBar: {
    width: 5,
    borderRadius: 3,
  },
  miniValue: {
    fontSize: 17,
    fontWeight: '800',
    color: BETTER_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: BETTER_COLORS.inkSecondary,
    marginTop: 1,
  },
  chartWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingTop: 6,
  },
  barColumnWrap: {
    flex: 1,
  },
  barColumn: {
    alignItems: 'center',
    gap: 8,
  },
  barTrackArea: {
    height: 98,
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 5,
  },
  qualifiedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BETTER_COLORS.yellow,
  },
  qualifiedDotSelected: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pillBar: {
    width: 24,
    borderRadius: 9,
  },
  barDayLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: BETTER_COLORS.inkMuted,
  },
  barDayLabelActive: {
    color: BETTER_COLORS.navy,
    fontWeight: '800',
  },
});
