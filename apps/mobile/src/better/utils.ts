import type {
  DayCompletionMap,
  ScheduleBlock,
  StreakStats,
  TimePeriod,
  WeekDayInfo,
} from './types';

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function formatReadableDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  const dow = DAY_SHORT[dt.getDay()];
  const mon = MONTH_SHORT[dt.getMonth()];
  return `${dow}, ${mon} ${dt.getDate()}`;
}

export function getGreeting(now: Date): string {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function parseMinutes(hhmm: string): number {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = Number.isFinite(hRaw) ? Math.max(0, Math.min(23, hRaw!)) : 8;
  const m = Number.isFinite(mRaw) ? Math.max(0, Math.min(59, mRaw!)) : 0;
  return h * 60 + m;
}

export function minutesToHHMM(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const mins = parseMinutes(hhmm);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatTimeCompact(hhmm: string): string {
  const mins = parseMinutes(hhmm);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h24 >= 12 ? 'p' : 'a';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, '0')}${suffix}`;
}

export function formatEndTime12h(startTime: string, durationMinutes: number): string {
  const endMins = parseMinutes(startTime) + durationMinutes;
  return formatTime12h(minutesToHHMM(endMins));
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function getPeriodForTime(hhmm: string): TimePeriod {
  const mins = parseMinutes(hhmm);
  if (mins < 12 * 60) return 'morning';
  if (mins < 17 * 60) return 'afternoon';
  return 'evening';
}

export function getBlocksForDate(
  blocks: ScheduleBlock[],
  dateKey: string
): ScheduleBlock[] {
  return blocks
    .filter((b) => b.isRoutine || b.scheduledDate === dateKey)
    .sort((a, b) => {
      const diff = parseMinutes(a.startTime) - parseMinutes(b.startTime);
      if (diff !== 0) return diff;
      return a.title.localeCompare(b.title);
    });
}

export function getRequiredCountForStreak(totalCount: number, thresholdPct: number): number {
  if (totalCount <= 0) return 0;
  if (thresholdPct <= 1) return 1;
  return Math.max(1, Math.ceil((totalCount * thresholdPct) / 100));
}

export function isDayQualified(
  doneCount: number,
  totalCount: number,
  thresholdPct: number
): boolean {
  if (totalCount <= 0) return false;
  const required = getRequiredCountForStreak(totalCount, thresholdPct);
  return doneCount >= required;
}

export function getDayCompletionCounts(
  blocks: ScheduleBlock[],
  completions: DayCompletionMap,
  dateKey: string
): { done: number; total: number; pct: number; completedSet: Set<string> } {
  const dayBlocks = getBlocksForDate(blocks, dateKey);
  const validIds = new Set(dayBlocks.map((b) => b.id));
  const rawDone = completions[dateKey] ?? [];
  const completedSet = new Set(rawDone.filter((id) => validIds.has(id)));
  const done = completedSet.size;
  const total = dayBlocks.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, pct, completedSet };
}

export function computeStreakStats(
  blocks: ScheduleBlock[],
  completions: DayCompletionMap,
  todayKey: string,
  thresholdPct: number,
  storedBestStreak: number
): StreakStats {
  const todayStats = getDayCompletionCounts(blocks, completions, todayKey);
  const todayRequired = getRequiredCountForStreak(todayStats.total, thresholdPct);
  const todayQualified = isDayQualified(todayStats.done, todayStats.total, thresholdPct);
  const remainingForStreak = Math.max(0, todayRequired - todayStats.done);

  // Calculate current streak: if today already qualified, count backward from today;
  // otherwise count backward from yesterday so an active streak isn't broken mid-day.
  let currentStreak = 0;
  let cursor = todayQualified ? todayKey : addDays(todayKey, -1);
  for (let i = 0; i < 365; i += 1) {
    const counts = getDayCompletionCounts(blocks, completions, cursor);
    if (isDayQualified(counts.done, counts.total, thresholdPct)) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  // Compute Monday..Sunday week containing today
  const todayDate = parseDateKey(todayKey);
  const dayOfWeek = todayDate.getDay(); // 0=Sun..6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mondayKey = addDays(todayKey, diffToMonday);

  // Start weekly average from the earliest logged day in the current week (or today on Day 1)
  // so brand-new users aren't penalized for days before they started using BETTER.
  const weekLoggedDates = Object.keys(completions).filter(
    (dk) => dk >= mondayKey && dk <= todayKey && (completions[dk]?.length ?? 0) > 0
  );
  const avgStartKey =
    weekLoggedDates.length > 0 ? weekLoggedDates.sort()[0]! : todayKey;

  const weekDays: WeekDayInfo[] = [];
  let sumPctActive = 0;
  let activeDayCount = 0;
  let weeklyDoneTotal = 0;

  for (let i = 0; i < 7; i += 1) {
    const dk = addDays(mondayKey, i);
    const dt = parseDateKey(dk);
    const shortLabel = DAY_SHORT[dt.getDay()]!;
    const counts = getDayCompletionCounts(blocks, completions, dk);
    const isToday = dk === todayKey;
    const isFuture = dk > todayKey;
    const qualified = !isFuture && isDayQualified(counts.done, counts.total, thresholdPct);

    if (!isFuture) {
      weeklyDoneTotal += counts.done;
      if (dk >= avgStartKey) {
        sumPctActive += counts.pct;
        activeDayCount += 1;
      }
    }

    weekDays.push({
      dateKey: dk,
      shortLabel,
      letter: shortLabel.charAt(0),
      dayNum: dt.getDate(),
      isToday,
      isFuture,
      doneCount: counts.done,
      totalCount: counts.total,
      pct: counts.pct,
      qualified,
    });
  }

  const weeklyAvgPct =
    activeDayCount > 0 ? Math.round(sumPctActive / activeDayCount) : 0;
  const bestStreak = Math.max(storedBestStreak, currentStreak);

  return {
    currentStreak,
    bestStreak,
    todayQualified,
    todayPct: todayStats.pct,
    todayDone: todayStats.done,
    todayTotal: todayStats.total,
    remainingForStreak,
    weeklyAvgPct,
    weeklyDoneTotal,
    weekDays,
  };
}

export function findActiveBlock(
  dayBlocks: ScheduleBlock[],
  completedSet: Set<string>,
  isToday: boolean,
  nowMinutes: number
): { block: ScheduleBlock | null; status: 'now' | 'next' | 'done' | 'empty' } {
  if (dayBlocks.length === 0) {
    return { block: null, status: 'empty' };
  }

  const uncompleted = dayBlocks.filter((b) => !completedSet.has(b.id));
  if (uncompleted.length === 0) {
    return { block: null, status: 'done' };
  }

  if (!isToday) {
    return { block: uncompleted[0] ?? null, status: 'next' };
  }

  // 1. Currently ongoing uncompleted block
  const inWindow = uncompleted.find((b) => {
    const start = parseMinutes(b.startTime);
    const end = start + b.durationMinutes;
    return nowMinutes >= start && nowMinutes < end;
  });
  if (inWindow) {
    return { block: inWindow, status: 'now' };
  }

  // 2. Next upcoming uncompleted block
  const upcoming = uncompleted.find((b) => parseMinutes(b.startTime) >= nowMinutes);
  if (upcoming) {
    return { block: upcoming, status: 'next' };
  }

  // 3. Earlier uncompleted block still remaining today
  return { block: uncompleted[0] ?? null, status: 'next' };
}

export function getTotalScheduledMinutes(dayBlocks: ScheduleBlock[]): number {
  return dayBlocks.reduce((acc, b) => acc + b.durationMinutes, 0);
}
