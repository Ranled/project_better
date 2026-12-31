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
import type { LifePillar } from '@project-better/core';
import { useAppTheme } from '../context/ThemeContext';
import type { NewGoalInput } from '../context/AppStoreContext';

interface GoalModalProps {
  visible: boolean;
  onClose: () => void;
  pillars: LifePillar[];
  defaultPillarId?: string;
  onSave: (input: NewGoalInput) => void;
}

export function GoalModal({
  visible,
  onClose,
  pillars,
  defaultPillarId,
  onSave,
}: GoalModalProps) {
  const { colors, fonts } = useAppTheme();
  const [pillarId, setPillarId] = useState(pillars[0]?.id ?? 'pillar_craft');
  const [title, setTitle] = useState('');
  const [whyStatement, setWhyStatement] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [milestone1, setMilestone1] = useState('');
  const [milestone2, setMilestone2] = useState('');
  const [milestone3, setMilestone3] = useState('');

  useEffect(() => {
    if (!visible) return;
    setPillarId(defaultPillarId ?? pillars[0]?.id ?? 'pillar_craft');
    setTitle('');
    setWhyStatement('');
    setTargetDate('');
    setMilestone1('');
    setMilestone2('');
    setMilestone3('');
  }, [visible, defaultPillarId, pillars]);

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      pillarId,
      title: title.trim(),
      whyStatement: whyStatement.trim(),
      targetDate: /^\d{4}-\d{2}-\d{2}$/.test(targetDate.trim()) ? targetDate.trim() : undefined,
      milestoneTitles: [milestone1, milestone2, milestone3].map((m) => m.trim()).filter(Boolean),
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={[styles.sheet, { backgroundColor: colors.bg, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.serif }]}>
              New Goal
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Feather name="x" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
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
                    <Text style={[styles.chipText, { color: selected ? p.color : colors.textSecondary }]}>
                      {p.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Goal Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Run my first 10K, Ship my portfolio"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Why This Matters</Text>
            <TextInput
              value={whyStatement}
              onChangeText={setWhyStatement}
              placeholder="Who are you becoming by achieving this?"
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                styles.input,
                styles.multiline,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Target Date (optional, YYYY-MM-DD)
            </Text>
            <TextInput
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="2027-03-01"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Starter Milestones</Text>
            {[
              { val: milestone1, set: setMilestone1, ph: 'Milestone 1 (e.g., Complete first 2 weeks)' },
              { val: milestone2, set: setMilestone2, ph: 'Milestone 2 (optional)' },
              { val: milestone3, set: setMilestone3, ph: 'Milestone 3 (optional)' },
            ].map((item, idx) => (
              <TextInput
                key={idx}
                value={item.val}
                onChangeText={item.set}
                placeholder={item.ph}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.text,
                    marginBottom: 8,
                  },
                ]}
              />
            ))}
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
                { backgroundColor: title.trim() ? colors.accent : colors.surfaceMuted },
              ]}
            >
              <Text
                style={[
                  styles.primaryText,
                  { color: title.trim() ? colors.accentText : colors.textMuted },
                ]}
              >
                Create Goal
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
    maxHeight: '88%',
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
  multiline: {
    minHeight: 72,
    textAlignVertical: 'top',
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
