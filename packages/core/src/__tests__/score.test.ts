import { describe, expect, it } from 'vitest';
import { calculateDailyBetterScore, createInitialState, getHabitLogKey } from '../index';

describe('Daily Better Score (0–100)', () => {
  it('scores 100 when all scheduled habits, reflection, and mood+energy are completed', () => {
    const state = createInitialState(new Date('2026-11-01T08:00:00.000Z'));
    state.habits.push({
      id: 'h1',
      pillarId: 'pillar_health',
      title: 'Read',
      type: 'count',
      targetValue: 20,
      unit: 'pages',
      timeOfDay: 'evening',
      schedule: { kind: 'daily' },
      archived: false,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
    });

    state.habitLogs[getHabitLogKey('h1', '2026-11-01')] = {
      id: getHabitLogKey('h1', '2026-11-01'),
      habitId: 'h1',
      date: '2026-11-01',
      value: 20,
      status: 'completed',
      updatedAt: '2026-11-01T20:00:00.000Z',
    };

    state.checkIns['2026-11-01'] = {
      date: '2026-11-01',
      mood: 4,
      energy: 5,
      winToday: 'Finished chapter 3',
      frictionToday: '',
      onePercentTweak: 'Keep phone outside bedroom',
      notes: '',
      updatedAt: '2026-11-01T21:00:00.000Z',
    };

    const score = calculateDailyBetterScore(state, '2026-11-01');
    expect(score.habitPoints).toBe(70);
    expect(score.reflectionPoints).toBe(20);
    expect(score.moodEnergyPoints).toBe(10);
    expect(score.totalScore).toBe(100);
  });

  it('awards proportional habit points for partial quantitative progress and partial mood', () => {
    const state = createInitialState(new Date('2026-11-01T08:00:00.000Z'));
    state.habits.push({
      id: 'h1',
      pillarId: 'pillar_health',
      title: 'Water',
      type: 'count',
      targetValue: 8,
      unit: 'glasses',
      timeOfDay: 'anytime',
      schedule: { kind: 'daily' },
      archived: false,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
    });

    state.habitLogs[getHabitLogKey('h1', '2026-11-01')] = {
      id: getHabitLogKey('h1', '2026-11-01'),
      habitId: 'h1',
      date: '2026-11-01',
      value: 4, // 50% of 8
      status: 'partial',
      updatedAt: '2026-11-01T15:00:00.000Z',
    };

    state.checkIns['2026-11-01'] = {
      date: '2026-11-01',
      mood: 4,
      winToday: '',
      frictionToday: '',
      onePercentTweak: '',
      notes: '',
      updatedAt: '2026-11-01T15:00:00.000Z',
    };

    const score = calculateDailyBetterScore(state, '2026-11-01');
    expect(score.habitPoints).toBe(35);
    expect(score.reflectionPoints).toBe(0);
    expect(score.moodEnergyPoints).toBe(5);
    expect(score.totalScore).toBe(40);
  });

  it('grants Rest Grace on a global rest day while preserving reflection and mood weighting', () => {
    const state = createInitialState(new Date('2026-11-01T08:00:00.000Z'));
    state.habits.push({
      id: 'h1',
      pillarId: 'pillar_health',
      title: 'Run',
      type: 'binary',
      targetValue: 1,
      unit: 'check',
      timeOfDay: 'morning',
      schedule: { kind: 'daily' },
      archived: false,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
    });
    state.checkIns['2026-11-01'] = {
      date: '2026-11-01',
      mood: 3,
      energy: 2,
      winToday: 'Listened to my body and rested.',
      frictionToday: '',
      onePercentTweak: '',
      notes: '',
      isGlobalRestDay: true,
      updatedAt: '2026-11-01T21:00:00.000Z',
    };

    const score = calculateDailyBetterScore(state, '2026-11-01');
    expect(score.isRestDay).toBe(true);
    expect(score.habitPoints).toBe(70);
    expect(score.totalScore).toBe(100);
  });
});
