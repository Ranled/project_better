import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hapticLight, hapticSuccess, hapticTick } from '../../services/haptics';
import { QUICK_ADD_PRESETS } from '../defaults';
import { BETTER_COLORS, BETTER_SHADOWS } from '../theme';
import type { BlockIcon, ScheduleBlock } from '../types';
import {
  formatDuration,
  formatEndTime12h,
  formatTime12h,
  minutesToHHMM,
  parseMinutes,
} from '../utils';
import { BLOCK_ICON_OPTIONS } from './BlockIconBadge';
import { GlossyNavyCard } from './GlossyNavyCard';
import { PressableScale } from './PressableScale';

const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120] as const;

const QUICK_START_TIMES = [
  '06:00',
  '07:30',
  '09:00',
  '12:00',
  '14:00',
  '17:30',
  '20:00',
  '21:30',
] as const;

interface ScheduleModalProps {
  visible: boolean;
  editingBlock: ScheduleBlock | null;
  selectedDateKey: string;
  onClose: () => void;
  onSave: (block: ScheduleBlock) => void;
  onDelete?: (id: string) => void;
}

/**
 * Add / Edit Schedule Block sheet inspired by Reference Screen 3 ("Send money"):
 * glossy curved deep-navy header, prominent time readout with quick pills, icon selector,
 * and full-width primary dark CTA button.
 */
export function ScheduleModal({
  visible,
  editingBlock,
  selectedDateKey,
  onClose,
  onSave,
  onDelete,
}: ScheduleModalProps) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [icon, setIcon] = useState<BlockIcon>('laptop');
  const [isRoutine, setIsRoutine] = useState(true);
  const [reminderEnabled, setReminderEnabled] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (editingBlock) {
      setTitle(editingBlock.title);
      setNote(editingBlock.note ?? '');
      setStartTime(editingBlock.startTime);
      setDurationMinutes(editingBlock.durationMinutes);
      setIcon(editingBlock.icon);
      setIsRoutine(editingBlock.isRoutine);
      setReminderEnabled(Boolean(editingBlock.reminderEnabled));
    } else {
      setTitle('');
      setNote('');
      setStartTime('09:00');
      setDurationMinutes(45);
      setIcon('laptop');
      setIsRoutine(true);
      setReminderEnabled(false);
    }
  }, [visible, editingBlock]);

  const adjustTime = (deltaMins: number) => {
    void hapticTick();
    setStartTime((prev) => minutesToHHMM(parseMinutes(prev) + deltaMins));
  };

  const applyPreset = (preset: (typeof QUICK_ADD_PRESETS)[number]) => {
    void hapticTick();
    setTitle(preset.title);
    setStartTime(preset.startTime);
    setDurationMinutes(preset.durationMinutes);
    setIcon(preset.icon);
  };

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      Alert.alert('Add a title', 'Give this schedule block a short name first.');
      return;
    }
    void hapticSuccess();
    const block: ScheduleBlock = {
      id: editingBlock?.id ?? `block-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      note: note.trim() || undefined,
      startTime,
      durationMinutes,
      icon,
      isRoutine,
      scheduledDate: isRoutine ? undefined : editingBlock?.scheduledDate ?? selectedDateKey,
      reminderEnabled,
    };
    onSave(block);
    onClose();
  };

  const handleDelete = () => {
    if (!editingBlock || !onDelete) return;
    Alert.alert('Delete schedule block?', `Remove "${editingBlock.title}" from your routine?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void hapticLight();
          onDelete(editingBlock.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Glossy Deep Navy Curved Top Header (Reference Screen 3) */}
        <GlossyNavyCard
          variant="header"
          borderRadius={0}
          style={[styles.curvedHeader, { paddingTop: Math.max(insets.top + 12, 46) }]}
        >
          <View style={styles.headerTopRow}>
            <PressableScale
              onPress={onClose}
              style={styles.backBtnWrap}
              contentStyle={styles.backBtn}
              accessibilityLabel="Close schedule editor"
            >
              <Ionicons name="chevron-back" size={20} color={BETTER_COLORS.white} />
              <Text style={styles.headerTitle}>
                {editingBlock ? 'Edit Block' : 'Add to Schedule'}
              </Text>
            </PressableScale>

            {editingBlock && onDelete ? (
              <PressableScale
                onPress={handleDelete}
                contentStyle={styles.deletePill}
                accessibilityLabel="Delete block"
              >
                <Ionicons name="trash-outline" size={16} color="#FCA5A5" />
              </PressableScale>
            ) : (
              <View style={styles.headerPreviewBadge}>
                <Text style={styles.headerPreviewText}>{formatDuration(durationMinutes)}</Text>
              </View>
            )}
          </View>

          <View style={styles.headerSummaryRow}>
            <Text style={styles.headerSummaryTime}>
              {formatTime12h(startTime)} – {formatEndTime12h(startTime, durationMinutes)}
            </Text>
            <View style={styles.headerRoutinePill}>
              <View style={styles.yellowDot} />
              <Text style={styles.headerRoutineText}>
                {isRoutine ? 'Daily Routine' : 'One-Day Block'}
              </Text>
            </View>
          </View>
        </GlossyNavyCard>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, 32) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Quick Presets for 2-second creation */}
          {!editingBlock && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Quick templates</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.presetRow}
              >
                {QUICK_ADD_PRESETS.map((preset) => (
                  <PressableScale
                    key={preset.label}
                    onPress={() => applyPreset(preset)}
                    contentStyle={styles.presetChip}
                  >
                    <Text style={styles.presetChipText}>{preset.label}</Text>
                  </PressableScale>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Title & Note Card */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>What are you doing?</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Deep Work, Workout, Read 20 mins"
              placeholderTextColor={BETTER_COLORS.inkMuted}
              style={styles.titleInput}
              returnKeyType="done"
              maxLength={60}
            />
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Optional short note"
              placeholderTextColor={BETTER_COLORS.inkMuted}
              style={styles.noteInput}
              returnKeyType="done"
              maxLength={90}
            />
          </View>

          {/* Time & Duration Card (Modeled after Reference Screen 3's "$50.00" + pills) */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Start time & duration</Text>
            <View style={styles.timeStepperRow}>
              <PressableScale
                onPress={() => adjustTime(-15)}
                contentStyle={styles.stepBtn}
                accessibilityLabel="15 minutes earlier"
              >
                <Ionicons name="remove" size={20} color={BETTER_COLORS.navy} />
                <Text style={styles.stepBtnText}>15m</Text>
              </PressableScale>

              <View style={styles.bigTimeWrap}>
                <Text style={styles.bigTime}>{formatTime12h(startTime)}</Text>
                <Text style={styles.bigTimeSub}>
                  Ends {formatEndTime12h(startTime, durationMinutes)}
                </Text>
              </View>

              <PressableScale
                onPress={() => adjustTime(15)}
                contentStyle={styles.stepBtn}
                accessibilityLabel="15 minutes later"
              >
                <Ionicons name="add" size={20} color={BETTER_COLORS.navy} />
                <Text style={styles.stepBtnText}>15m</Text>
              </PressableScale>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickTimesRow}
            >
              {QUICK_START_TIMES.map((t) => {
                const active = t === startTime;
                return (
                  <PressableScale
                    key={t}
                    onPress={() => {
                      void hapticTick();
                      setStartTime(t);
                    }}
                    contentStyle={[styles.timeChip, active && styles.timeChipActive]}
                  >
                    <Text style={[styles.timeChipText, active && styles.timeChipTextActive]}>
                      {formatTime12h(t)}
                    </Text>
                  </PressableScale>
                );
              })}
            </ScrollView>

            <View style={styles.divider} />

            <Text style={styles.subLabel}>Duration</Text>
            <View style={styles.durationRow}>
              {DURATION_OPTIONS.map((mins) => {
                const active = durationMinutes === mins;
                return (
                  <PressableScale
                    key={mins}
                    onPress={() => {
                      void hapticTick();
                      setDurationMinutes(mins);
                    }}
                    contentStyle={[styles.pillOption, active && styles.pillOptionActive]}
                  >
                    <Text style={[styles.pillOptionText, active && styles.pillOptionTextActive]}>
                      {formatDuration(mins)}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          {/* Icon & Repeat Card (Modeled after Reference Screen 3's circular strip) */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Choose an icon</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.iconRow}
            >
              {BLOCK_ICON_OPTIONS.map((opt) => {
                const active = icon === opt.key;
                return (
                  <PressableScale
                    key={opt.key}
                    onPress={() => {
                      void hapticTick();
                      setIcon(opt.key);
                    }}
                    contentStyle={styles.iconOptionWrap}
                  >
                    <View style={[styles.iconCircle, active && styles.iconCircleActive]}>
                      <Ionicons
                        name={opt.ionicon}
                        size={20}
                        color={active ? BETTER_COLORS.yellow : BETTER_COLORS.navy}
                      />
                    </View>
                    <Text style={[styles.iconLabel, active && styles.iconLabelActive]}>
                      {opt.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </ScrollView>

            <View style={styles.divider} />

            {/* Daily Routine vs One-Day Segmented Control */}
            <View style={styles.segmentWrap}>
              <PressableScale
                onPress={() => {
                  void hapticTick();
                  setIsRoutine(true);
                }}
                style={styles.segmentFlex}
                contentStyle={[styles.segmentBtn, isRoutine && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, isRoutine && styles.segmentTextActive]}>
                  Daily Routine
                </Text>
              </PressableScale>
              <PressableScale
                onPress={() => {
                  void hapticTick();
                  setIsRoutine(false);
                }}
                style={styles.segmentFlex}
                contentStyle={[styles.segmentBtn, !isRoutine && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, !isRoutine && styles.segmentTextActive]}>
                  Selected Day Only
                </Text>
              </PressableScale>
            </View>

            {isRoutine && (
              <View style={styles.reminderRow}>
                <View style={styles.reminderCopy}>
                  <Text style={styles.reminderTitle}>Block reminder</Text>
                  <Text style={styles.reminderSub}>
                    Notify at {formatTime12h(startTime)} when reminders are enabled
                  </Text>
                </View>
                <Switch
                  value={reminderEnabled}
                  onValueChange={(v) => {
                    void hapticTick();
                    setReminderEnabled(v);
                  }}
                  trackColor={{ false: BETTER_COLORS.border, true: BETTER_COLORS.cobalt }}
                  thumbColor={reminderEnabled ? BETTER_COLORS.yellow : BETTER_COLORS.white}
                />
              </View>
            )}
          </View>

          {/* Full-width Glossy Navy CTA Button (Reference Screen 3 bottom button) */}
          <PressableScale onPress={handleSave} style={styles.ctaWrap}>
            <GlossyNavyCard variant="navy" borderRadius={20} style={styles.ctaCard}>
              <View style={styles.ctaInner}>
                <Text style={styles.ctaText}>
                  {editingBlock ? 'Save Changes' : 'Save to Schedule'}
                </Text>
                <View style={styles.ctaArrowBadge}>
                  <Ionicons name="arrow-forward" size={16} color={BETTER_COLORS.navyDeep} />
                </View>
              </View>
            </GlossyNavyCard>
          </PressableScale>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BETTER_COLORS.bg,
  },
  curvedHeader: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtnWrap: {
    alignSelf: 'flex-start',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: BETTER_COLORS.white,
    letterSpacing: -0.3,
  },
  deletePill: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(220, 38, 38, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPreviewBadge: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(253, 213, 30, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(253, 213, 30, 0.45)',
  },
  headerPreviewText: {
    fontSize: 12,
    fontWeight: '700',
    color: BETTER_COLORS.yellow,
    fontVariant: ['tabular-nums'],
  },
  headerSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  headerSummaryTime: {
    fontSize: 14,
    fontWeight: '600',
    color: BETTER_COLORS.whiteSoft,
    fontVariant: ['tabular-nums'],
  },
  headerRoutinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  yellowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BETTER_COLORS.yellow,
  },
  headerRoutineText: {
    fontSize: 11,
    fontWeight: '700',
    color: BETTER_COLORS.white,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: BETTER_COLORS.inkSecondary,
    paddingHorizontal: 2,
  },
  presetRow: {
    gap: 8,
    paddingVertical: 2,
  },
  presetChip: {
    backgroundColor: BETTER_COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: BETTER_COLORS.navy,
  },
  card: {
    backgroundColor: BETTER_COLORS.surface,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
    ...BETTER_SHADOWS.cardSubtle,
  },
  cardLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
    marginBottom: 12,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: BETTER_COLORS.inkSecondary,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  titleInput: {
    backgroundColor: BETTER_COLORS.bg,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    fontWeight: '600',
    color: BETTER_COLORS.ink,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
  },
  noteInput: {
    marginTop: 10,
    backgroundColor: BETTER_COLORS.bg,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: BETTER_COLORS.inkSecondary,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
  },
  timeStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  stepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: BETTER_COLORS.surfaceSoft,
  },
  stepBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: BETTER_COLORS.navy,
  },
  bigTimeWrap: {
    alignItems: 'center',
  },
  bigTime: {
    fontSize: 28,
    fontWeight: '800',
    color: BETTER_COLORS.navy,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  bigTimeSub: {
    fontSize: 12,
    fontWeight: '600',
    color: BETTER_COLORS.inkSecondary,
    marginTop: 2,
  },
  quickTimesRow: {
    gap: 8,
    paddingBottom: 2,
  },
  timeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: BETTER_COLORS.bg,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
  },
  timeChipActive: {
    backgroundColor: BETTER_COLORS.cobalt,
    borderColor: BETTER_COLORS.cobalt,
  },
  timeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: BETTER_COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  timeChipTextActive: {
    color: BETTER_COLORS.white,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: BETTER_COLORS.border,
    marginVertical: 14,
  },
  durationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillOption: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: BETTER_COLORS.bg,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
  },
  pillOptionActive: {
    backgroundColor: BETTER_COLORS.navy,
    borderColor: BETTER_COLORS.navy,
  },
  pillOptionText: {
    fontSize: 13,
    fontWeight: '700',
    color: BETTER_COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  pillOptionTextActive: {
    color: BETTER_COLORS.yellow,
  },
  iconRow: {
    gap: 12,
    paddingVertical: 2,
  },
  iconOptionWrap: {
    alignItems: 'center',
    gap: 6,
    width: 56,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: BETTER_COLORS.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconCircleActive: {
    backgroundColor: BETTER_COLORS.navy,
    borderColor: BETTER_COLORS.yellow,
  },
  iconLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: BETTER_COLORS.inkMuted,
  },
  iconLabelActive: {
    color: BETTER_COLORS.navy,
    fontWeight: '700',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: BETTER_COLORS.surfaceSoft,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentFlex: {
    flex: 1,
  },
  segmentBtn: {
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: BETTER_COLORS.navy,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: BETTER_COLORS.inkSecondary,
  },
  segmentTextActive: {
    color: BETTER_COLORS.white,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: BETTER_COLORS.border,
  },
  reminderCopy: {
    flex: 1,
    paddingRight: 12,
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
  },
  reminderSub: {
    fontSize: 12,
    color: BETTER_COLORS.inkSecondary,
    marginTop: 2,
  },
  ctaWrap: {
    marginTop: 4,
  },
  ctaCard: {
    ...BETTER_SHADOWS.hero,
  },
  ctaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 17,
    gap: 10,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '800',
    color: BETTER_COLORS.white,
    letterSpacing: -0.2,
  },
  ctaArrowBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BETTER_COLORS.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
