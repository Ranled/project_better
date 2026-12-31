export type TimePeriod = 'morning' | 'afternoon' | 'evening';

export type PeriodFilter = 'all' | TimePeriod;

export type BlockIcon =
  | 'sun'
  | 'fitness'
  | 'laptop'
  | 'book'
  | 'restaurant'
  | 'walk'
  | 'moon'
  | 'water'
  | 'sparkles';

export interface ScheduleBlock {
  id: string;
  title: string;
  note?: string;
  /** 24-hour "HH:MM" format, e.g. "06:30" or "14:00" */
  startTime: string;
  durationMinutes: number;
  icon: BlockIcon;
  /** true = repeats every day as part of daily routine; false = one-off for scheduledDate */
  isRoutine: boolean;
  /** YYYY-MM-DD when isRoutine is false */
  scheduledDate?: string;
  reminderEnabled?: boolean;
}

export type DayCompletionMap = Record<string, string[]>;

export interface BetterSettings {
  userName: string;
  /** 1 = at least 1 block, otherwise minimum completion % (50, 75, 100) */
  streakThresholdPct: number;
  remindersEnabled: boolean;
}

export interface BetterState {
  version: number;
  blocks: ScheduleBlock[];
  completions: DayCompletionMap;
  bestStreak: number;
  settings: BetterSettings;
}

export interface WeekDayInfo {
  dateKey: string;
  shortLabel: string;
  letter: string;
  dayNum: number;
  isToday: boolean;
  isFuture: boolean;
  doneCount: number;
  totalCount: number;
  pct: number;
  qualified: boolean;
}

export interface StreakStats {
  currentStreak: number;
  bestStreak: number;
  todayQualified: boolean;
  todayPct: number;
  todayDone: number;
  todayTotal: number;
  remainingForStreak: number;
  weeklyAvgPct: number;
  weeklyDoneTotal: number;
  weekDays: WeekDayInfo[];
}
