import { diffDays } from './dates';
import { getHabitLogKey } from './defaults';
import {
  getHabitCreatedDate,
  getHabitProgressRatio,
  isHabitScheduledOnDate,
  isRestDayForHabit,
} from './streaks';
import type { DailyBetterScore, DailyCheckIn, DateString, Habit, ProjectBetterState } from './types';

export const BETTER_SCORE_WEIGHTS = {
  habits: 70,
  reflection: 20,
  moodEnergy: 10,
} as const;

export function hasCompletedReflection(checkIn?: DailyCheckIn): boolean {
  if (!checkIn) return false;
  return Boolean(
    checkIn.winToday.trim().length > 0 ||
      checkIn.frictionToday.trim().length > 0 ||
      checkIn.onePercentTweak.trim().length > 0 ||
      checkIn.notes.trim().length > 0,
  );
}

export function getScheduledHabitsForDate(state: ProjectBetterState, dateStr: DateString): Habit[] {
  return state.habits.filter((habit) => {
    if (habit.archived) return false;
    const log = state.habitLogs[getHabitLogKey(habit.id, dateStr)];
    const createdDate = getHabitCreatedDate(habit);
    if (!log && diffDays(createdDate, dateStr) < 0) {
      return false;
    }
    return isHabitScheduledOnDate(habit, dateStr) || Boolean(log);
  });
}

/**
 * Daily Better Score (0–100):
 * - Habits: 70 points (proportional completion across scheduled non-rest habits)
 * - Nightly Reflection: 20 points (at least one reflection prompt filled)
 * - Mood & Energy: 10 points (5 pts for mood + 5 pts for energy)
 *
 * Planned Rest Days grant forgiving Rest Grace (70 habit points) while flagging `isRestDay: true`.
 */
export function calculateDailyBetterScore(
  state: ProjectBetterState,
  dateStr: DateString,
): DailyBetterScore {
  const checkIn = state.checkIns[dateStr];
  const isGlobalRestDay = Boolean(checkIn?.isGlobalRestDay);
  const scheduledHabits = getScheduledHabitsForDate(state, dateStr);

  const nonRestHabits = isGlobalRestDay
    ? []
    : scheduledHabits.filter(
        (habit) => !isRestDayForHabit(habit.id, dateStr, state.habitLogs, state.checkIns),
      );

  let completedEquivalent = 0;
  for (const habit of nonRestHabits) {
    const log = state.habitLogs[getHabitLogKey(habit.id, dateStr)];
    completedEquivalent += getHabitProgressRatio(habit, log);
  }

  let habitPoints = 0;
  if (isGlobalRestDay) {
    habitPoints = BETTER_SCORE_WEIGHTS.habits;
  } else if (nonRestHabits.length > 0) {
    habitPoints = Math.round((completedEquivalent / nonRestHabits.length) * BETTER_SCORE_WEIGHTS.habits);
  } else if (scheduledHabits.length > 0) {
    // Every scheduled habit today was individually marked as Rest
    habitPoints = BETTER_SCORE_WEIGHTS.habits;
  }

  const reflectionDone = hasCompletedReflection(checkIn);
  const reflectionPoints = reflectionDone ? BETTER_SCORE_WEIGHTS.reflection : 0;

  const hasMood = checkIn?.mood !== undefined;
  const hasEnergy = checkIn?.energy !== undefined;
  const moodEnergyPoints = (hasMood ? 5 : 0) + (hasEnergy ? 5 : 0);

  const totalScore = Math.min(100, habitPoints + reflectionPoints + moodEnergyPoints);

  return {
    date: dateStr,
    totalScore,
    habitPoints,
    reflectionPoints,
    moodEnergyPoints,
    scheduledHabitsCount: nonRestHabits.length,
    completedHabitsEquivalent: Number(completedEquivalent.toFixed(2)),
    isRestDay: isGlobalRestDay || (scheduledHabits.length > 0 && nonRestHabits.length === 0),
    hasReflection: reflectionDone,
    hasMoodEnergy: hasMood && hasEnergy,
  };
}
