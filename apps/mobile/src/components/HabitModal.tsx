import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import type {
  Goal,
  Habit,
  HabitSchedule,
  HabitType,
  LifePillar,
  TimeOfDay,
} from '@project-better/core';
import { useAppTheme } from '../context/ThemeContext';
import type { NewHabitInput } from '../context/AppStoreContext';

interface HabitModalProps {
  visible: boolean;
  onClose: () => void;
  pillars: LifePillar[];
  goals: Goal[];
  editingHabit?: Habit | null;
  defaultPillarId?: string;
  onSave: (input: NewHabitInput, editingId?: string) => void;
  onDelete?: (habitId: string) => void;
}

const TIME_OPTIONS: Array<{ value: TimeOfDay; label: string }> = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'anytime', label: 'Anytime' },
];

const TYPE_OPTIONS: Array<{ value: HabitType; label: string; hint: string }> = [
  { value: 'binary', label: 'Check-off', hint: 'Done / Not done' },
  { value: 'count', label: 'Quantitative', hint: 'Pages, glasses, reps' },
  { value: 'timed', label: 'Timed', hint: 'Minutes + Focus Timer' },
];

const DAY_CHIPS = [
  { day: 1, label: 'M' },
  { day: 2, label: 'T' },
  { day: 3, label: 'W' },
  { day: 4, label: 'T' },
  { day: 5, label: 'F' },
  { day: 6, label: 'S' },
  { day: 0, label: 'S' },
];

export function HabitModal({
  visible,
  onClose,
  pillars,
  goals,
  editingHabit,
  defaultPillarId,
  onSave,
  onDelete,
}: HabitModalProps) {
  const { colors, fonts } = useAppTheme();

  const [title, setTitle] = useState('');
  const [pillarId, setPillarId] = useState(pillars[0]?.id ?? 'pillar_health');
  const [goalId, setGoalId] = useState<string | undefined>(undefined);
  const [type, setType] = useState<HabitType>('binary');
  const [targetStr, setTargetStr] = useState('1');
  const [unit, setUnit] = useState('check');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [scheduleKind, setScheduleKind] = useState<HabitSchedule['kind']>('daily');
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [weeklyQuota, setWeeklyQuota] = useState(5);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (editingHabit) {
      setTitle(editingHabit.title);
      setPillarId(editingHabit.pillarId);
      setGoalId(editingHabit.goalId);
      setType(editingHabit.type);
      setTargetStr(String(editingHabit.targetValue));
      setUnit(editingHabit.unit);
      setTimeOfDay(editingHabit.timeOfDay);
      setScheduleKind(editingHabit.schedule.kind);
      if (editingHabit.schedule.kind === 'weekdays') {
        setSelectedDays(editingHabit.schedule.days);
      } else if (editingHabit.schedule.kind === 'weekly_quota') {
        setWeeklyQuota(editingHabit.schedule.daysPerWeek);
      }
      setNotes(editingHabit.notes ?? '');
    } else {
      setTitle('');
      setPillarId(defaultPillarId ?? pillars[0]?.id ?? 'pillar_health');
      setGoalId(undefined);
      setType('binary');
      setTargetStr('1');
      setUnit('check');
      setTimeOfDay('morning');
      setScheduleKind('daily');
      setSelectedDays([1, 2, 3, 4, 5]);
      setWeeklyQuota(5);
      setNotes('');
    }
  }, [visible, editingHabit, defaultPillarId, pillars]);

  const handleTypeSelect = (nextType: HabitType) => {
    setType(nextType);
    if (nextType === 'binary') {
      setTargetStr('1');
      setUnit('check');
    } else if (nextType === 'count') {
      if (targetStr === '1') setTargetStr('10');
      if (unit === 'check' || unit === 'min') setUnit('pages');
    } else if (nextType === 'timed') {
      if (targetStr === '1') setTargetStr('25');
      setUnit('min');
    }
  };

  const toggleDay = (d: number) => {
    setSelectedDays((prev) => {
      if (prev.includes(d)) {
        return prev.length > 1 ? prev.filter((x) => x !== d) : prev;
      }
      return [...prev, d];
    });
  };

  const handleSave = () => {
    if (!title.trim()) return;
    const parsedTarget = Math.max(1, parseInt(targetStr, 10) || 1);
    const schedule: HabitSchedule =
      scheduleKind === 'daily'
        ? { kind: 'daily' }
        : scheduleKind === 'weekdays'
          ? { kind: 'weekdays', days: selectedDays }
          : { kind: 'weekly_quota', daysPerWeek: weeklyQuota };

    onSave(
      {
        title: title.trim(),
        pillarId,
        goalId,
        type,
        targetValue: type === 'binary' ? 1 : parsedTarget,
        unit: type === 'binary' ? 'check' : unit.trim() || (type === 'timed' ? 'min' : 'units'),
        timeOfDay,
        schedule,
        notes: notes.trim() || undefined,
      },
      editingHabit?.id,
    );
    onClose();
  };

  const activeGoals = goals.filter((g) => !g.archived);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={[styles.sheet, { backgroundColor: colors.bg, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.serif }]}>
              {editingHabit ? 'Edit Habit' : 'New Habit'}
            </Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Feather name="x" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Habit name</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Read 15 pages, Deep work 45m"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Life Pillar</Text>
            <View style={styles.wrapRow}>
              {pillars.map((p) => {
                const selected = p.id === pillarId;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => setPillarId(p.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? `${p.color}22` : colors.surface,
                        borderColor: selected ? p.color : colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.dot, { backgroundColor: p.color }]} />
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? p.color : colors.textSecondary },
                      ]}
                    >
                      {p.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Tracking Type</Text>
            <View style={styles.row3}>
              {TYPE_OPTIONS.map((opt) => {
                const selected = type === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => handleTypeSelect(opt.value)}
                    style={[
                      styles.typeCard,
                      {
                        backgroundColor: selected ? colors.accentSoft : colors.surface,
                        borderColor: selected ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeTitle,
                        { color: selected ? colors.accent : colors.text },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text style={[styles.typeHint, { color: colors.textMuted }]}>{opt.hint}</Text>
                  </Pressable>
                );
              })}
            </View>

            {type !== 'binary' ? (
              <View style={styles.targetRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>Daily Target</Text>
                  <TextInput
                    value={targetStr}
                    onChangeText={setTargetStr}
                    keyboardType="number-pad"
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                </View>
                <View style={{ flex: 1.4 }}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>Unit</Text>
                  <TextInput
                    value={unit}
                    onChangeText={setUnit}
                    placeholder={type === 'timed' ? 'min' : 'pages, glasses'}
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                </View>
              </View>
            ) : null}

            <Text style={[styles.label, { color: colors.textSecondary }]}>Routine Time of Day</Text>
            <View style={styles.wrapRow}>
              {TIME_OPTIONS.map((opt) => {
                const selected = timeOfDay === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setTimeOfDay(opt.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? colors.accent : colors.surface,
                        borderColor: selected ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? colors.accentText : colors.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Schedule</Text>
            <View style={styles.wrapRow}>
              {(
                [
                  { kind: 'daily', label: 'Every Day' },
                  { kind: 'weekdays', label: 'Specific Days' },
                  { kind: 'weekly_quota', label: 'X Days / Week' },
                ] as const
              ).map((opt) => {
                const selected = scheduleKind === opt.kind;
                return (
                  <Pressable
                    key={opt.kind}
                    onPress={() => setScheduleKind(opt.kind)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? colors.accentSoft : colors.surface,
                        borderColor: selected ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? colors.accent : colors.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {scheduleKind === 'weekdays' ? (
              <View style={styles.daysRow}>
                {DAY_CHIPS.map((d) => {
                  const selected = selectedDays.includes(d.day);
                  return (
                    <Pressable
                      key={d.day}
                      onPress={() => toggleDay(d.day)}
                      style={[
                        styles.dayCircle,
                        {
                          backgroundColor: selected ? colors.accent : colors.surface,
                          borderColor: selected ? colors.accent : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: selected ? colors.accentText : colors.textSecondary,
                          fontWeight: '700',
                          fontSize: 12,
                        }}
                      >
                        {d.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {scheduleKind === 'weekly_quota' ? (
              <View style={styles.quotaRow}>
                {[1, 2, 3, 4, 5, 6, 7].map((n) => {
                  const selected = weeklyQuota === n;
                  return (
                    <Pressable
                      key={n}
                      onPress={() => setWeeklyQuota(n)}
                      style={[
                        styles.dayCircle,
                        {
                          backgroundColor: selected ? colors.accent : colors.surface,
                          borderColor: selected ? colors.accent : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: selected ? colors.accentText : colors.textSecondary,
                          fontWeight: '700',
                          fontSize: 12,
                        }}
                      >
                        {n}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {activeGoals.length > 0 ? (
              <>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Link to Goal (optional)
                </Text>
                <View style={styles.wrapRow}>
                  <Pressable
                    onPress={() => setGoalId(undefined)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: !goalId ? colors.accentSoft : colors.surface,
                        borderColor: !goalId ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: !goalId ? colors.accent : colors.textSecondary },
                      ]}
                    >
                      None
                    </Text>
                  </Pressable>
                  {activeGoals.map((g) => {
                    const selected = goalId === g.id;
                    return (
                      <Pressable
                        key={g.id}
                        onPress={() => setGoalId(g.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: selected ? colors.accentSoft : colors.surface,
                            borderColor: selected ? colors.accent : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: selected ? colors.accent : colors.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {g.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Cue / Implementation Note (optional)
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="e.g., Right after brewing coffee"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
            />

            {editingHabit && onDelete ? (
              <Pressable
                onPress={() => {
                  onDelete(editingHabit.id);
                  onClose();
                }}
                style={[styles.deleteBtn, { borderColor: colors.danger, backgroundColor: colors.dangerSoft }]}
              >
                <Feather name="trash-2" size={16} color={colors.danger} />
                <Text style={[styles.deleteText, { color: colors.danger }]}>Delete Habit</Text>
              </Pressable>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <Pressable
              onPress={onClose}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryText, { color: colors.textSecondary }]}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              disabled={!title.trim()}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: title.trim() ? colors.accent : colors.surfaceMuted,
                },
              ]}
            >
              <Text
                style={[
                  styles.primaryText,
                  { color: title.trim() ? colors.accentText : colors.textMuted },
                ]}
              >
                {editingHabit ? 'Save Changes' : 'Add Habit'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 13, 10, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    padding: 20,
    paddingBottom: 28,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 14,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  row3: {
    flexDirection: 'row',
    gap: 8,
  },
  typeCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  typeTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  typeHint: {
    fontSize: 11,
    marginTop: 2,
  },
  targetRow: {
    flexDirection: 'row',
    gap: 10,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  quotaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  deleteText: {
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '600',
  },
  primaryBtn: {
    flex: 1.5,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
