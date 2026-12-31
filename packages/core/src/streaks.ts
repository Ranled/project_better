import { addDays, diffDays, enumerateDates, getWeekday, getWeekEnd, getWeekStart, toDateString } from './dates';
import { getHabitLogKey } from './defaults';
import type {
  DailyCheckIn,
  DateString,
  Habit,
  HabitLog,
  ProjectBetterState,
  StreakSummary,
} from './types';

export const STREAK_SHIELD_EARN_INTERVAL = 7;
export const MAX_STREAK_SHIELDS = 3;

export function getHabitCreatedDate(habit: Habit): DateString {
  const parsed = new Date(habit.createdAt);
  if (Number.isNaN(parsed.getTime())) {
    return '2026-01-01';
  }
  return toDateString(parsed);
}

export function isHabitScheduledOnDate(habit: Habit, dateStr: DateString): boolean {
  switch (habit.schedule.kind) {
    case 'daily':
      return true;
    case 'weekdays':
      return habit.schedule.days.includes(getWeekday(dateStr));
    case 'weekly_quota':
      return true;
  }
}

export function getHabitProgressRatio(habit: Habit, log?: HabitLog): number {
  if (!log) return 0;
  if (log.status === 'rest') return 0;
  if (log.status === 'completed') return 1;
  if (habit.targetValue <= 0) return log.value > 0 ? 1 : 0;
  return Math.max(0, Math.min(1, log.value / habit.targetValue));
}

export function isHabitCompletedOnDate(habit: Habit, log?: HabitLog): boolean {
  if (!log || log.status === 'rest') return false;
  if (log.status === 'completed') return true;
  return habit.targetValue > 0 && log.value >= habit.targetValue;
}

export function isRestDayForHabit(
  habitId: string,
  dateStr: DateString,
  habitLogs: Record<string, HabitLog>,
  checkIns: Record<DateString, DailyCheckIn>,
): boolean {
  const log = habitLogs[getHabitLogKey(habitId, dateStr)];
  if (log?.status === 'rest') return true;
  return Boolean(checkIns[dateStr]?.isGlobalRestDay);
}

/**
 * Calculates forgiving streak summary for a habit up to `asOfDate`:
 * - Earn +1 automatic Streak Shield every 7 consecutive completions (max 3 banked).
 * - "Never Miss Twice": 1 unexcused missed scheduled day automatically consumes 1 shield
 *   to keep the streak alive, provided the prior scheduled day was not already shielded.
 * - Planned Rest Days (habit-level or global) pause streaks neutrally without burning shields.
 * - Today (`asOfDate`) never penalizes or burns a shield while still pending.
 */
export function calculateHabitStreak(
  habit: Habit,
  habitLogs: Record<string, HabitLog>,
  checkIns: Record<DateString, DailyCheckIn>,
  asOfDate: DateString,
): StreakSummary {
  const habitSpecificDates = Object.values(habitLogs)
    .filter((l) => l.habitId === habit.id && diffDays(l.date, asOfDate) >= 0)
    .map((l) => l.date)
    .sort();

  const createdDate = getHabitCreatedDate(habit);
  const earliestLogDate = habitSpecificDates[0];
  let startDate = earliestLogDate && diffDays(earliestLogDate, createdDate) > 0
    ? earliestLogDate
    : createdDate;

  if (diffDays(startDate, asOfDate) < 0) {
    startDate = asOfDate;
  }

  const dates = enumerateDates(startDate, asOfDate);

  let currentStreak = 0;
  let bestStreak = 0;
  let consecutiveForShield = 0;
  let shieldsAvailable = 0;
  let shieldsEarnedTotal = 0;
  let shieldsUsedTotal = 0;
  let totalCompletions = 0;
  let lastScheduledWasShielded = false;
  const shieldUsedOnDates: DateString[] = [];
  const restDates: DateString[] = [];

  if (habit.schedule.kind === 'weekly_quota') {
    const quota = Math.max(1, Math.min(7, habit.schedule.daysPerWeek));
    // Group dates into ISO weeks (Mon..Sun)
    const weeksMap = new Map<DateString, DateString[]>();
    for (const d of dates) {
      const ws = getWeekStart(d);
      const list = weeksMap.get(ws) ?? [];
      list.push(d);
      weeksMap.set(ws, list);
    }

    const sortedWeeks = Array.from(weeksMap.keys()).sort();
    for (const weekStart of sortedWeeks) {
      const weekDates = weeksMap.get(weekStart) ?? [];
      const weekEnd = getWeekEnd(weekStart);
      const isCurrentIncompleteWeek = diffDays(asOfDate, weekEnd) > 0;

      let weekCompleted = 0;
      let weekRestDays = 0;
      for (const d of weekDates) {
        const log = habitLogs[getHabitLogKey(habit.id, d)];
        const isRest = isRestDayForHabit(habit.id, d, habitLogs, checkIns);
        if (isRest) {
          weekRestDays += 1;
          restDates.push(d);
        } else if (isHabitCompletedOnDate(habit, log)) {
          weekCompleted += 1;
          totalCompletions += 1;
          currentStreak += 1;
          consecutiveForShield += 1;
          if (currentStreak > bestStreak) bestStreak = currentStreak;
          if (consecutiveForShield >= STREAK_SHIELD_EARN_INTERVAL) {
            if (shieldsAvailable < MAX_STREAK_SHIELDS) {
              shieldsAvailable += 1;
              shieldsEarnedTotal += 1;
            }
            consecutiveForShield = 0;
          }
        }
      }

      if (!isCurrentIncompleteWeek) {
        const effectiveQuota = Math.max(1, Math.min(quota, weekDates.length - weekRestDays));
        if (weekDates.length - weekRestDays <= 0) {
          // Entire week rested
          continue;
        }
        if (weekCompleted >= effectiveQuota) {
          lastScheduledWasShielded = false;
        } else if (currentStreak > 0 && shieldsAvailable > 0 && !lastScheduledWasShielded) {
          shieldsAvailable -= 1;
          shieldsUsedTotal += 1;
          shieldUsedOnDates.push(weekEnd);
          lastScheduledWasShielded = true;
          consecutiveForShield = 0;
        } else {
          currentStreak = 0;
          consecutiveForShield = 0;
          lastScheduledWasShielded = false;
        }
      }
    }
  } else {
    for (const d of dates) {
      const log = habitLogs[getHabitLogKey(habit.id, d)];
      const isRest = isRestDayForHabit(habit.id, d, habitLogs, checkIns);
      const scheduled = isHabitScheduledOnDate(habit, d);
      const completed = isHabitCompletedOnDate(habit, log);
      const isToday = d === asOfDate;

      if (isRest) {
        restDates.push(d);
        continue;
      }

      if (completed) {
        totalCompletions += 1;
        currentStreak += 1;
        consecutiveForShield += 1;
        lastScheduledWasShielded = false;
        if (currentStreak > bestStreak) bestStreak = currentStreak;

        if (consecutiveForShield >= STREAK_SHIELD_EARN_INTERVAL) {
          if (shieldsAvailable < MAX_STREAK_SHIELDS) {
            shieldsAvailable += 1;
            shieldsEarnedTotal += 1;
          }
          consecutiveForShield = 0;
        }
        continue;
      }

      if (!scheduled) {
        continue;
      }

      // Scheduled day and NOT completed:
      // Do not penalize today while the day is still in progress.
      if (isToday) {
        continue;
      }

      // Past scheduled missed day: apply "Never Miss Twice" + automatic shield if eligible.
      if (currentStreak > 0 && shieldsAvailable > 0 && !lastScheduledWasShielded) {
        shieldsAvailable -= 1;
        shieldsUsedTotal += 1;
        shieldUsedOnDates.push(d);
        lastScheduledWasShielded = true;
        consecutiveForShield = 0;
      } else {
        currentStreak = 0;
        consecutiveForShield = 0;
        lastScheduledWasShielded = false;
      }
    }
  }

  // Rolling 14-day consistency rate
  const windowStart = addDays(asOfDate, -13);
  const windowDates = enumerateDates(windowStart, asOfDate);
  let scheduledInWindow = 0;
  let completedInWindow = 0;

  for (const d of windowDates) {
    if (diffDays(startDate, d) < 0) continue;
    const isRest = isRestDayForHabit(habit.id, d, habitLogs, checkIns);
    if (isRest) continue;
    const log = habitLogs[getHabitLogKey(habit.id, d)];
    if (habit.schedule.kind === 'weekly_quota') {
      scheduledInWindow += 1;
      completedInWindow += getHabitProgressRatio(habit, log);
    } else if (isHabitScheduledOnDate(habit, d)) {
      scheduledInWindow += 1;
      completedInWindow += getHabitProgressRatio(habit, log);
    }
  }

  let rolling14DayRate = 0;
  if (scheduledInWindow > 0) {
    if (habit.schedule.kind === 'weekly_quota') {
      const targetForWindow = Math.max(1, (habit.schedule.daysPerWeek / 7) * scheduledInWindow);
      rolling14DayRate = Math.min(1, completedInWindow / targetForWindow);
    } else {
      rolling14DayRate = Math.min(1, completedInWindow / scheduledInWindow);
    }
  }

  // Status today
  const todayLog = habitLogs[getHabitLogKey(habit.id, asOfDate)];
  let statusToday: StreakSummary['statusToday'] = 'pending';
  if (isRestDayForHabit(habit.id, asOfDate, habitLogs, checkIns)) {
    statusToday = 'rest';
  } else if (isHabitCompletedOnDate(habit, todayLog)) {
    statusToday = 'completed';
  } else if (todayLog && todayLog.value > 0) {
    statusToday = 'partial';
  } else if (!isHabitScheduledOnDate(habit, asOfDate)) {
    statusToday = 'unscheduled';
  }

  return {
    currentStreak,
    bestStreak,
    shieldsAvailable,
    shieldsEarnedTotal,
    shieldsUsedTotal,
    shieldUsedOnDates,
    restDates,
    rolling14DayRate,
    totalCompletions,
    statusToday,
  };
}

export function calculateAllHabitStreaks(
  state: ProjectBetterState,
  asOfDate: DateString,
): Record<string, StreakSummary> {
  const result: Record<string, StreakSummary> = {};
  for (const habit of state.habits) {
    result[habit.id] = calculateHabitStreak(habit, state.habitLogs, state.checkIns, asOfDate);
  }
  return result;
}
