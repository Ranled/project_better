import { describe, expect, it } from 'vitest';
import {
  addDays,
  buildActivityHeatmap,
  calculateGoalProgress,
  calculateHabitCorrelations,
  calculatePillarBalance,
  calculateWeeklySummary,
  createInitialState,
  getHabitLogKey,
} from '../index';

describe('Analytics, Heatmaps, Correlations & Weekly Review', () => {
  it('builds an aligned 12-week heatmap and pillar balance', () => {
    const state = createInitialState(new Date('2026-11-01T08:00:00.000Z'));
    state.habits.push({
      id: 'h1',
      pillarId: 'pillar_health',
      title: 'Walk',
      type: 'binary',
      targetValue: 1,
      unit: 'check',
      timeOfDay: 'morning',
      schedule: { kind: 'daily' },
      archived: false,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
    });

    for (let i = 0; i < 7; i++) {
      const d = addDays('2026-11-02', i);
      state.habitLogs[getHabitLogKey('h1', d)] = {
        id: getHabitLogKey('h1', d),
        habitId: 'h1',
        date: d,
        value: 1,
        status: 'completed',
        updatedAt: `${d}T09:00:00.000Z`,
      };
      state.checkIns[d] = {
        date: d,
        mood: 5,
        energy: 4,
        winToday: 'Consistent week',
        frictionToday: '',
        onePercentTweak: '',
        notes: '',
        updatedAt: `${d}T21:00:00.000Z`,
      };
    }

    const heatmap = buildActivityHeatmap(state, '2026-11-08', 12);
    expect(heatmap.length).toBe(84);
    const nov8 = heatmap.find((c) => c.date === '2026-11-08');
    expect(nov8?.level).toBe(4);
    expect(nov8?.score).toBe(100);

    const balance = calculatePillarBalance(state, '2026-11-08', 7);
    const health = balance.find((p) => p.pillarId === 'pillar_health');
    expect(health?.completionRate).toBe(1);

    const weekly = calculateWeeklySummary(state, '2026-11-08');
    expect(weekly.weekStart).toBe('2026-11-02');
    expect(weekly.weekEnd).toBe('2026-11-08');
    expect(weekly.averageBetterScore).toBe(100);
    expect(weekly.reflectionsCompleted).toBe(7);
    expect(weekly.avgMood).toBe(5);
  });

  it('computes mood and energy deltas accurately when enough samples exist', () => {
    const state = createInitialState(new Date('2026-11-01T08:00:00.000Z'));
    state.habits.push({
      id: 'h1',
      pillarId: 'pillar_mind',
      title: 'Meditate',
      type: 'timed',
      targetValue: 10,
      unit: 'min',
      timeOfDay: 'morning',
      schedule: { kind: 'daily' },
      archived: false,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
    });

    // 3 days done -> mood 5, energy 4
    for (const d of ['2026-11-01', '2026-11-02', '2026-11-03']) {
      state.habitLogs[getHabitLogKey('h1', d)] = {
        id: getHabitLogKey('h1', d),
        habitId: 'h1',
        date: d,
        value: 10,
        status: 'completed',
        updatedAt: `${d}T09:00:00.000Z`,
      };
      state.checkIns[d] = {
        date: d,
        mood: 5,
        energy: 4,
        winToday: '',
        frictionToday: '',
        onePercentTweak: '',
        notes: '',
        updatedAt: `${d}T21:00:00.000Z`,
      };
    }

    // 2 days skipped -> mood 3, energy 2
    for (const d of ['2026-11-04', '2026-11-05']) {
      state.checkIns[d] = {
        date: d,
        mood: 3,
        energy: 2,
        winToday: '',
        frictionToday: '',
        onePercentTweak: '',
        notes: '',
        updatedAt: `${d}T21:00:00.000Z`,
      };
    }

    const correlations = calculateHabitCorrelations(state, '2026-11-05', 14);
    expect(correlations).toHaveLength(1);
    expect(correlations[0]?.hasEnoughData).toBe(true);
    expect(correlations[0]?.moodDelta).toBe(2);
    expect(correlations[0]?.energyDelta).toBe(2);
  });

  it('blends goal milestone completion and linked habit consistency', () => {
    const state = createInitialState(new Date('2026-11-01T08:00:00.000Z'));
    state.goals.push({
      id: 'g1',
      pillarId: 'pillar_craft',
      title: 'Launch Project Better',
      whyStatement: 'Build a tool that helps me grow 1% daily',
      milestones: [
        { id: 'm1', title: 'Core engine', completed: true },
        { id: 'm2', title: 'Android app', completed: false },
      ],
      archived: false,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
    });
    state.habits.push({
      id: 'h1',
      pillarId: 'pillar_craft',
      goalId: 'g1',
      title: 'Code 45m',
      type: 'timed',
      targetValue: 45,
      unit: 'min',
      timeOfDay: 'morning',
      schedule: { kind: 'daily' },
      archived: false,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
    });
    state.habitLogs[getHabitLogKey('h1', '2026-11-01')] = {
      id: getHabitLogKey('h1', '2026-11-01'),
      habitId: 'h1',
      date: '2026-11-01',
      value: 45,
      status: 'completed',
      updatedAt: '2026-11-01T10:00:00.000Z',
    };

    const progress = calculateGoalProgress(state.goals[0]!, state, '2026-11-01');
    expect(progress.milestoneProgress).toBe(0.5);
    expect(progress.linkedHabits14DayRate).toBe(1);
    // 0.5 * 0.7 + 1.0 * 0.3 = 0.65
    expect(progress.overallProgress).toBeCloseTo(0.65, 2);
  });
});
