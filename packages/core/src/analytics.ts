import { addDays, diffDays, enumerateDates, getWeekEnd, getWeekStart } from './dates';
import { getHabitLogKey } from './defaults';
import { calculateDailyBetterScore, hasCompletedReflection } from './score';
import {
  calculateHabitStreak,
  getHabitCreatedDate,
  getHabitProgressRatio,
  isHabitCompletedOnDate,
  isHabitScheduledOnDate,
  isRestDayForHabit,
} from './streaks';
import type {
  DailyBetterScore,
  DateString,
  Goal,
  HabitCorrelation,
  HeatmapCell,
  PillarBalanceStat,
  ProjectBetterState,
  WeeklySummaryMetrics,
} from './types';

export function scoreToHeatmapLevel(score: number, hasActivity: boolean): 0 | 1 | 2 | 3 | 4 {
  if (!hasActivity || score <= 0) return 0;
  if (score < 35) return 1;
  if (score < 65) return 2;
  if (score < 85) return 3;
  return 4;
}

/**
 * Generates an aligned Monday..Sunday heatmap grid covering `weeks` full weeks
 * ending on the week containing `endDate`.
 */
export function buildActivityHeatmap(
  state: ProjectBetterState,
  endDate: DateString,
  weeks = 12,
): HeatmapCell[] {
  const currentWeekEnd = getWeekEnd(endDate);
  const startDate = addDays(currentWeekEnd, -(weeks * 7 - 1));
  const dates = enumerateDates(startDate, currentWeekEnd);

  return dates.map((date) => {
    if (diffDays(date, endDate) < 0) {
      return {
        date,
        score: 0,
        level: 0,
        isRestDay: false,
        hasActivity: false,
      };
    }

    const daily = calculateDailyBetterScore(state, date);
    const hasLogOnDate = Object.values(state.habitLogs).some((l) => l.date === date && l.value > 0);
    const hasActivity = hasLogOnDate || daily.hasReflection || daily.moodEnergyPoints > 0 || daily.isRestDay;

    return {
      date,
      score: hasActivity ? daily.totalScore : 0,
      level: scoreToHeatmapLevel(daily.totalScore, hasActivity),
      isRestDay: daily.isRestDay,
      hasActivity,
    };
  });
}

export function buildBetterScoreTrend(
  state: ProjectBetterState,
  endDate: DateString,
  days = 14,
): DailyBetterScore[] {
  const startDate = addDays(endDate, -(days - 1));
  return enumerateDates(startDate, endDate).map((date) => calculateDailyBetterScore(state, date));
}

export function calculatePillarBalance(
  state: ProjectBetterState,
  endDate: DateString,
  days = 14,
): PillarBalanceStat[] {
  const startDate = addDays(endDate, -(days - 1));
  const dates = enumerateDates(startDate, endDate);

  return [...state.pillars]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((pillar) => {
      const pillarHabits = state.habits.filter((h) => !h.archived && h.pillarId === pillar.id);
      let scheduledDaysCount = 0;
      let completedDaysCount = 0;

      for (const habit of pillarHabits) {
        const createdDate = getHabitCreatedDate(habit);
        for (const date of dates) {
          const log = state.habitLogs[getHabitLogKey(habit.id, date)];
          if (!log && diffDays(createdDate, date) < 0) continue;
          if (isRestDayForHabit(habit.id, date, state.habitLogs, state.checkIns)) continue;
          if (!isHabitScheduledOnDate(habit, date)) continue;

          scheduledDaysCount += 1;
          completedDaysCount += getHabitProgressRatio(habit, log);
        }
      }

      return {
        pillarId: pillar.id,
        pillarName: pillar.name,
        color: pillar.color,
        identityStatement: pillar.identityStatement,
        activeHabitsCount: pillarHabits.length,
        completionRate: scheduledDaysCount > 0 ? Math.min(1, completedDaysCount / scheduledDaysCount) : 0,
        completedDaysCount: Number(completedDaysCount.toFixed(1)),
        scheduledDaysCount,
      };
    });
}

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
}

/**
 * Compares average Mood & Energy on days each habit was completed vs skipped.
 * Requires at least 2 logged check-in days in both buckets to flag `hasEnoughData = true`.
 */
export function calculateHabitCorrelations(
  state: ProjectBetterState,
  endDate: DateString,
  days = 30,
): HabitCorrelation[] {
  const startDate = addDays(endDate, -(days - 1));
  const dates = enumerateDates(startDate, endDate);

  return state.habits
    .filter((h) => !h.archived)
    .map((habit) => {
      const moodDone: number[] = [];
      const moodSkip: number[] = [];
      const energyDone: number[] = [];
      const energySkip: number[] = [];
      let completedSampleCount = 0;
      let missedSampleCount = 0;

      for (const date of dates) {
        const checkIn = state.checkIns[date];
        if (!checkIn || (checkIn.mood === undefined && checkIn.energy === undefined)) {
          continue;
        }
        if (isRestDayForHabit(habit.id, date, state.habitLogs, state.checkIns)) {
          continue;
        }
        const log = state.habitLogs[getHabitLogKey(habit.id, date)];
        const done = isHabitCompletedOnDate(habit, log);

        if (done) {
          completedSampleCount += 1;
          if (checkIn.mood !== undefined) moodDone.push(checkIn.mood);
          if (checkIn.energy !== undefined) energyDone.push(checkIn.energy);
        } else if (isHabitScheduledOnDate(habit, date)) {
          missedSampleCount += 1;
          if (checkIn.mood !== undefined) moodSkip.push(checkIn.mood);
          if (checkIn.energy !== undefined) energySkip.push(checkIn.energy);
        }
      }

      const avgMoodDone = avg(moodDone);
      const avgMoodSkip = avg(moodSkip);
      const avgEnergyDone = avg(energyDone);
      const avgEnergySkip = avg(energySkip);

      const moodDelta =
        avgMoodDone !== null && avgMoodSkip !== null
          ? Number((avgMoodDone - avgMoodSkip).toFixed(2))
          : null;
      const energyDelta =
        avgEnergyDone !== null && avgEnergySkip !== null
          ? Number((avgEnergyDone - avgEnergySkip).toFixed(2))
          : null;

      return {
        habitId: habit.id,
        habitTitle: habit.title,
        pillarId: habit.pillarId,
        completedSampleCount,
        missedSampleCount,
        avgMoodWhenDone: avgMoodDone,
        avgMoodWhenSkipped: avgMoodSkip,
        moodDelta,
        avgEnergyWhenDone: avgEnergyDone,
        avgEnergyWhenSkipped: avgEnergySkip,
        energyDelta,
        hasEnoughData: completedSampleCount >= 2 && missedSampleCount >= 2,
      };
    })
    .sort((a, b) => {
      if (a.hasEnoughData !== b.hasEnoughData) return a.hasEnoughData ? -1 : 1;
      return Math.abs(b.moodDelta ?? 0) - Math.abs(a.moodDelta ?? 0);
    });
}

export function calculateWeeklySummary(
  state: ProjectBetterState,
  anyDateInWeek: DateString,
): WeeklySummaryMetrics {
  const weekStart = getWeekStart(anyDateInWeek);
  const weekEnd = getWeekEnd(anyDateInWeek);
  const dates = enumerateDates(weekStart, weekEnd);

  const dailyScores = dates.map((d) => calculateDailyBetterScore(state, d));
  const activeScores = dailyScores.filter(
    (s) => s.totalScore > 0 || s.scheduledHabitsCount > 0 || s.isRestDay,
  );

  const averageBetterScore =
    activeScores.length > 0
      ? Math.round(activeScores.reduce((sum, s) => sum + s.totalScore, 0) / activeScores.length)
      : 0;

  let bestDayDate: DateString | null = null;
  let bestDayScore = 0;
  for (const s of dailyScores) {
    if (s.totalScore > bestDayScore) {
      bestDayScore = s.totalScore;
      bestDayDate = s.date;
    }
  }

  let totalScheduled = 0;
  let totalCompleted = 0;
  let reflectionsCompleted = 0;
  const moods: number[] = [];
  const energies: number[] = [];

  for (const date of dates) {
    const checkIn = state.checkIns[date];
    if (hasCompletedReflection(checkIn)) reflectionsCompleted += 1;
    if (checkIn?.mood !== undefined) moods.push(checkIn.mood);
    if (checkIn?.energy !== undefined) energies.push(checkIn.energy);
  }

  const habitRates: Array<{ habitId: string; title: string; rate: number }> = [];
  let shieldsUsedThisWeek = 0;

  for (const habit of state.habits.filter((h) => !h.archived)) {
    let sched = 0;
    let done = 0;
    const createdDate = getHabitCreatedDate(habit);

    for (const date of dates) {
      const log = state.habitLogs[getHabitLogKey(habit.id, date)];
      if (!log && diffDays(createdDate, date) < 0) continue;
      if (isRestDayForHabit(habit.id, date, state.habitLogs, state.checkIns)) continue;
      if (!isHabitScheduledOnDate(habit, date)) continue;
      sched += 1;
      done += getHabitProgressRatio(habit, log);
    }

    totalScheduled += sched;
    totalCompleted += done;

    if (sched > 0) {
      habitRates.push({
        habitId: habit.id,
        title: habit.title,
        rate: Math.min(1, done / sched),
      });
    }

    const streak = calculateHabitStreak(habit, state.habitLogs, state.checkIns, weekEnd);
    shieldsUsedThisWeek += streak.shieldUsedOnDates.filter(
      (d) => diffDays(weekStart, d) >= 0 && diffDays(d, weekEnd) >= 0,
    ).length;
  }

  habitRates.sort((a, b) => b.rate - a.rate);
  const strongestHabit = habitRates[0] ?? null;
  const needsCareHabit = habitRates.length > 1 ? habitRates[habitRates.length - 1] ?? null : null;

  return {
    weekStart,
    weekEnd,
    averageBetterScore,
    bestDayDate,
    bestDayScore,
    habitCompletionRate: totalScheduled > 0 ? Math.min(1, totalCompleted / totalScheduled) : 0,
    totalHabitCompletions: Math.round(totalCompleted),
    reflectionsCompleted,
    avgMood: avg(moods),
    avgEnergy: avg(energies),
    shieldsUsedThisWeek,
    pillarBalance: calculatePillarBalance(state, weekEnd, 7),
    strongestHabit,
    needsCareHabit,
  };
}

export interface GoalProgressSummary {
  completedMilestones: number;
  totalMilestones: number;
  milestoneProgress: number; // 0..1
  linkedHabitsCount: number;
  linkedHabits14DayRate: number; // 0..1
  overallProgress: number; // 0..1
}

export function calculateGoalProgress(
  goal: Goal,
  state: ProjectBetterState,
  asOfDate: DateString,
): GoalProgressSummary {
  const totalMilestones = goal.milestones.length;
  const completedMilestones = goal.milestones.filter((m) => m.completed).length;
  const milestoneProgress = totalMilestones > 0 ? completedMilestones / totalMilestones : 0;

  const linkedHabits = state.habits.filter((h) => !h.archived && h.goalId === goal.id);
  let linkedHabits14DayRate = 0;
  if (linkedHabits.length > 0) {
    const rates = linkedHabits.map(
      (h) => calculateHabitStreak(h, state.habitLogs, state.checkIns, asOfDate).rolling14DayRate,
    );
    linkedHabits14DayRate = rates.reduce((a, b) => a + b, 0) / rates.length;
  }

  let overallProgress = milestoneProgress;
  if (totalMilestones > 0 && linkedHabits.length > 0) {
    overallProgress = milestoneProgress * 0.7 + linkedHabits14DayRate * 0.3;
  } else if (totalMilestones === 0 && linkedHabits.length > 0) {
    overallProgress = linkedHabits14DayRate;
  }

  return {
    completedMilestones,
    totalMilestones,
    milestoneProgress,
    linkedHabitsCount: linkedHabits.length,
    linkedHabits14DayRate,
    overallProgress: Math.max(0, Math.min(1, overallProgress)),
  };
}
