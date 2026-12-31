import { describe, expect, it } from 'vitest';
import { addDays, calculateHabitStreak, getHabitLogKey } from '../index';
import type { DailyCheckIn, Habit, HabitLog } from '../types';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    pillarId: 'pillar_health',
    title: 'Morning Walk',
    type: 'binary',
    targetValue: 1,
    unit: 'check',
    timeOfDay: 'morning',
    schedule: { kind: 'daily' },
    archived: false,
    createdAt: '2026-11-01T08:00:00.000Z',
    updatedAt: '2026-11-01T08:00:00.000Z',
    ...overrides,
  };
}

function makeLog(habitId: string, date: string, status: HabitLog['status'] = 'completed', value = 1): HabitLog {
  return {
    id: getHabitLogKey(habitId, date),
    habitId,
    date,
    value,
    status,
    updatedAt: `${date}T20:00:00.000Z`,
  };
}

describe('Forgiving Streaks & Earned Shields', () => {
  it('earns 1 automatic shield every 7 consecutive completions and caps at 3', () => {
    const habit = makeHabit({ createdAt: '2026-11-01T08:00:00.000Z' });
    const logs: Record<string, HabitLog> = {};
    for (let i = 0; i < 28; i++) {
      const d = addDays('2026-11-01', i);
      logs[getHabitLogKey('h1', d)] = makeLog('h1', d);
    }

    const summary = calculateHabitStreak(habit, logs, {}, '2026-11-28');
    expect(summary.currentStreak).toBe(28);
    expect(summary.bestStreak).toBe(28);
    expect(summary.shieldsAvailable).toBe(3);
    expect(summary.shieldsEarnedTotal).toBe(3);
  });

  it('auto-consumes 1 shield on a single missed day and preserves streak (Never Miss Twice)', () => {
    const habit = makeHabit({ createdAt: '2026-11-01T08:00:00.000Z' });
    const logs: Record<string, HabitLog> = {};
    // Complete days 1..7 (earns 1 shield), miss day 8, complete day 9
    for (let i = 0; i < 7; i++) {
      const d = addDays('2026-11-01', i);
      logs[getHabitLogKey('h1', d)] = makeLog('h1', d);
    }
    logs[getHabitLogKey('h1', '2026-11-09')] = makeLog('h1', '2026-11-09');

    const summary = calculateHabitStreak(habit, logs, {}, '2026-11-09');
    expect(summary.currentStreak).toBe(8);
    expect(summary.shieldsUsedTotal).toBe(1);
    expect(summary.shieldsAvailable).toBe(0);
    expect(summary.shieldUsedOnDates).toEqual(['2026-11-08']);
  });

  it('breaks streak if two scheduled days in a row are missed even when 2 shields exist', () => {
    const habit = makeHabit({ createdAt: '2026-11-01T08:00:00.000Z' });
    const logs: Record<string, HabitLog> = {};
    // 14 consecutive days -> 2 shields earned
    for (let i = 0; i < 14; i++) {
      const d = addDays('2026-11-01', i);
      logs[getHabitLogKey('h1', d)] = makeLog('h1', d);
    }
    // Miss Nov 15 and Nov 16, resume Nov 17
    logs[getHabitLogKey('h1', '2026-11-17')] = makeLog('h1', '2026-11-17');

    const summary = calculateHabitStreak(habit, logs, {}, '2026-11-17');
    expect(summary.shieldUsedOnDates).toEqual(['2026-11-15']);
    expect(summary.currentStreak).toBe(1);
    expect(summary.bestStreak).toBe(14);
    expect(summary.shieldsAvailable).toBe(1);
  });

  it('pauses streak cleanly on habit rest days and global rest days without consuming shields', () => {
    const habit = makeHabit({ createdAt: '2026-11-01T08:00:00.000Z' });
    const logs: Record<string, HabitLog> = {};
    for (let i = 0; i < 7; i++) {
      const d = addDays('2026-11-01', i);
      logs[getHabitLogKey('h1', d)] = makeLog('h1', d);
    }
    // Nov 8: habit rest day; Nov 9: global rest day; Nov 10: completed
    logs[getHabitLogKey('h1', '2026-11-08')] = makeLog('h1', '2026-11-08', 'rest', 0);
    const checkIns: Record<string, DailyCheckIn> = {
      '2026-11-09': {
        date: '2026-11-09',
        winToday: '',
        frictionToday: '',
        onePercentTweak: '',
        notes: '',
        isGlobalRestDay: true,
        updatedAt: '2026-11-09T10:00:00.000Z',
      },
    };
    logs[getHabitLogKey('h1', '2026-11-10')] = makeLog('h1', '2026-11-10');

    const summary = calculateHabitStreak(habit, logs, checkIns, '2026-11-10');
    expect(summary.currentStreak).toBe(8);
    expect(summary.shieldsUsedTotal).toBe(0);
    expect(summary.shieldsAvailable).toBe(1);
    expect(summary.restDates).toEqual(['2026-11-08', '2026-11-09']);
  });

  it('does not penalize today while pending', () => {
    const habit = makeHabit({ createdAt: '2026-11-01T08:00:00.000Z' });
    const logs: Record<string, HabitLog> = {};
    for (let i = 0; i < 7; i++) {
      const d = addDays('2026-11-01', i);
      logs[getHabitLogKey('h1', d)] = makeLog('h1', d);
    }

    const summary = calculateHabitStreak(habit, logs, {}, '2026-11-08');
    expect(summary.currentStreak).toBe(7);
    expect(summary.shieldsAvailable).toBe(1);
    expect(summary.shieldsUsedTotal).toBe(0);
    expect(summary.statusToday).toBe('pending');
  });

  it('respects weekday schedules without breaking over weekends', () => {
    // 2026-11-02 is Monday, 2026-11-06 is Friday, 2026-11-09 is Monday
    const habit = makeHabit({
      createdAt: '2026-11-02T08:00:00.000Z',
      schedule: { kind: 'weekdays', days: [1, 2, 3, 4, 5] },
    });
    const logs: Record<string, HabitLog> = {};
    for (const d of ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-09']) {
      logs[getHabitLogKey('h1', d)] = makeLog('h1', d);
    }

    const summary = calculateHabitStreak(habit, logs, {}, '2026-11-09');
    expect(summary.currentStreak).toBe(6);
    expect(summary.shieldsUsedTotal).toBe(0);
  });
});
