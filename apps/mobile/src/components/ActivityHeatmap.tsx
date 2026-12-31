import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatShortDate, type HeatmapCell } from '@project-better/core';
import { useAppTheme } from '../context/ThemeContext';

interface ActivityHeatmapProps {
  cells: HeatmapCell[];
}

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function ActivityHeatmap({ cells }: ActivityHeatmapProps) {
  const { colors } = useAppTheme();
  const [selected, setSelected] = useState<HeatmapCell | null>(null);

  const columns: HeatmapCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    columns.push(cells.slice(i, i + 7));
  }

  return (
    <View>
      <View style={styles.gridWrapper}>
        <View style={styles.weekdayCol}>
          {WEEKDAY_LABELS.map((label, idx) => (
            <View key={idx} style={styles.weekdayCell}>
              <Text style={[styles.weekdayText, { color: colors.textMuted }]}>
                {idx % 2 === 0 ? label : ''}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.columnsRow}>
          {columns.map((col, colIdx) => (
            <View key={colIdx} style={styles.column}>
              {col.map((cell) => {
                const isSelected = selected?.date === cell.date;
                const fill = cell.isRestDay ? colors.restSoft : colors.heatmap[cell.level];
                return (
                  <Pressable
                    key={cell.date}
                    onPress={() => setSelected(cell)}
                    accessibilityLabel={`${cell.date}, score ${cell.score}`}
                    style={[
                      styles.cell,
                      {
                        backgroundColor: fill,
                        borderColor: isSelected
                          ? colors.text
                          : cell.isRestDay
                            ? colors.rest
                            : 'transparent',
                        borderWidth: isSelected || cell.isRestDay ? 1.2 : 0,
                      },
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.selectedText, { color: colors.textSecondary }]}>
          {selected
            ? `${formatShortDate(selected.date)} — ${
                selected.isRestDay
                  ? `Rest Day (${selected.score})`
                  : selected.hasActivity
                    ? `Better Score ${selected.score}/100`
                    : 'No entries logged'
              }`
            : 'Tap any square to inspect a day'}
        </Text>
        <View style={styles.legend}>
          <Text style={[styles.legendLabel, { color: colors.textMuted }]}>Less</Text>
          {colors.heatmap.map((swatch, idx) => (
            <View key={idx} style={[styles.legendDot, { backgroundColor: swatch }]} />
          ))}
          <Text style={[styles.legendLabel, { color: colors.textMuted }]}>More</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gridWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  weekdayCol: {
    gap: 4,
    paddingTop: 1,
  },
  weekdayCell: {
    height: 17,
    justifyContent: 'center',
    width: 14,
  },
  weekdayText: {
    fontSize: 10,
    fontWeight: '600',
  },
  columnsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 3,
  },
  column: {
    flex: 1,
    gap: 4,
  },
  cell: {
    height: 17,
    borderRadius: 4,
  },
  footer: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectedText: {
    fontSize: 12,
    fontWeight: '500',
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
});
