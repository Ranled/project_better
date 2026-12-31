import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hapticLight, hapticSuccess, hapticTick } from '../../services/haptics';
import { BETTER_COLORS, BETTER_SHADOWS } from '../theme';
import type { BetterSettings } from '../types';
import { GlossyNavyCard } from './GlossyNavyCard';
import { PressableScale } from './PressableScale';

const BETTER_LOGO = require('../../../assets/better-logo.png');

const STREAK_GOAL_OPTIONS: Array<{ value: number; label: string; hint: string }> = [
  { value: 1, label: '1+ Task', hint: 'Easy start' },
  { value: 50, label: '50% Day', hint: 'Balanced' },
  { value: 75, label: '75% Day', hint: 'Focused' },
  { value: 100, label: '100% Day', hint: 'All-in' },
];

interface ProfileModalProps {
  visible: boolean;
  settings: BetterSettings;
  currentStreak: number;
  bestStreak: number;
  onClose: () => void;
  onSave: (next: BetterSettings) => void;
  onResetRoutine: () => void;
}

export function ProfileModal({
  visible,
  settings,
  currentStreak,
  bestStreak,
  onClose,
  onSave,
  onResetRoutine,
}: ProfileModalProps) {
  const insets = useSafeAreaInsets();
  const [userName, setUserName] = useState(settings.userName);
  const [threshold, setThreshold] = useState(settings.streakThresholdPct);
  const [reminders, setReminders] = useState(settings.remindersEnabled);

  useEffect(() => {
    if (!visible) return;
    setUserName(settings.userName);
    setThreshold(settings.streakThresholdPct);
    setReminders(settings.remindersEnabled);
  }, [visible, settings]);

  const handleSave = () => {
    void hapticSuccess();
    onSave({
      userName: userName.trim() || 'Project: BETTER',
      streakThresholdPct: threshold,
      remindersEnabled: reminders,
    });
    onClose();
  };

  const confirmReset = () => {
    Alert.alert(
      'Restore Starter Routine?',
      'This resets your schedule blocks back to the default whole-day routine. Your streak history stays safe.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: () => {
            void hapticLight();
            onResetRoutine();
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + 18, 24) },
          ]}
        >
          {/* Brand Header */}
          <GlossyNavyCard variant="navy" borderRadius={22} style={styles.brandBanner}>
            <View style={styles.brandBannerInner}>
              <Image source={BETTER_LOGO} style={styles.logo} resizeMode="contain" />
              <View style={styles.brandCopy}>
                <Text style={styles.brandTitle}>Project: BETTER</Text>
                <Text style={styles.brandSub}>
                  {currentStreak}d active streak · {bestStreak}d best
                </Text>
              </View>
              <PressableScale
                onPress={onClose}
                contentStyle={styles.closeBtn}
                accessibilityLabel="Close settings"
              >
                <Ionicons name="close" size={18} color={BETTER_COLORS.white} />
              </PressableScale>
            </View>
          </GlossyNavyCard>

          {/* Header Name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Header name</Text>
            <TextInput
              value={userName}
              onChangeText={setUserName}
              placeholder="Project: BETTER"
              placeholderTextColor={BETTER_COLORS.inkMuted}
              style={styles.input}
              maxLength={28}
            />
          </View>

          {/* Daily Streak Goal */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Daily streak rule</Text>
            <View style={styles.goalGrid}>
              {STREAK_GOAL_OPTIONS.map((opt) => {
                const active = threshold === opt.value;
                return (
                  <PressableScale
                    key={opt.value}
                    onPress={() => {
                      void hapticTick();
                      setThreshold(opt.value);
                    }}
                    style={styles.goalFlex}
                    contentStyle={[styles.goalChip, active && styles.goalChipActive]}
                  >
                    <Text style={[styles.goalLabel, active && styles.goalLabelActive]}>
                      {opt.label}
                    </Text>
                    <Text style={[styles.goalHint, active && styles.goalHintActive]}>
                      {opt.hint}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          {/* Reminders Toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>Routine reminders</Text>
              <Text style={styles.toggleSub}>
                Daily phone alerts for your scheduled blocks
              </Text>
            </View>
            <Switch
              value={reminders}
              onValueChange={(v) => {
                void hapticTick();
                setReminders(v);
              }}
              trackColor={{ false: BETTER_COLORS.border, true: BETTER_COLORS.cobalt }}
              thumbColor={reminders ? BETTER_COLORS.yellow : BETTER_COLORS.white}
            />
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <PressableScale onPress={handleSave} style={styles.saveWrap}>
              <GlossyNavyCard variant="navy" borderRadius={18}>
                <View style={styles.saveInner}>
                  <Text style={styles.saveText}>Save Preferences</Text>
                </View>
              </GlossyNavyCard>
            </PressableScale>

            <PressableScale onPress={confirmReset} contentStyle={styles.resetBtn}>
              <Text style={styles.resetText}>Restore default whole-day routine</Text>
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(1, 12, 40, 0.56)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: BETTER_COLORS.surface,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 20,
    gap: 16,
    ...BETTER_SHADOWS.hero,
  },
  brandBanner: {
    marginBottom: 2,
  },
  brandBannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 14,
  },
  brandCopy: {
    flex: 1,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: BETTER_COLORS.white,
    letterSpacing: 0.4,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '600',
    color: BETTER_COLORS.yellow,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
  },
  input: {
    backgroundColor: BETTER_COLORS.bg,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
  },
  goalGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  goalFlex: {
    flex: 1,
  },
  goalChip: {
    backgroundColor: BETTER_COLORS.bg,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
  },
  goalChipActive: {
    backgroundColor: BETTER_COLORS.navy,
    borderColor: BETTER_COLORS.navy,
  },
  goalLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: BETTER_COLORS.ink,
  },
  goalLabelActive: {
    color: BETTER_COLORS.yellow,
  },
  goalHint: {
    fontSize: 10,
    fontWeight: '600',
    color: BETTER_COLORS.inkMuted,
    marginTop: 2,
  },
  goalHintActive: {
    color: BETTER_COLORS.whiteSoft,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: BETTER_COLORS.bg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
  },
  toggleCopy: {
    flex: 1,
    paddingRight: 12,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
  },
  toggleSub: {
    fontSize: 12,
    color: BETTER_COLORS.inkSecondary,
    marginTop: 2,
  },
  actions: {
    gap: 10,
    marginTop: 2,
  },
  saveWrap: {
    width: '100%',
  },
  saveInner: {
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveText: {
    fontSize: 15,
    fontWeight: '800',
    color: BETTER_COLORS.white,
  },
  resetBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  resetText: {
    fontSize: 13,
    fontWeight: '600',
    color: BETTER_COLORS.inkSecondary,
  },
});
