export type DateString = string; // Canonical local calendar date: YYYY-MM-DD

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type HabitType = 'binary' | 'count' | 'timed';

export type HabitSchedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] } // 0 = Sun, 1 = Mon, ... 6 = Sat
  | { kind: 'weekly_quota'; daysPerWeek: number }; // 1..7

export type PillarIcon =
  | 'heart-pulse'
  | 'brain'
  | 'briefcase'
  | 'users'
  | 'compass'
  | 'sparkles'
  | 'book-open'
  | 'flame';

export interface LifePillar {
  id: string;
  name: string;
  identityStatement: string;
  color: string;
  icon: PillarIcon;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  pillarId: string;
  goalId?: string;
  title: string;
  notes?: string;
  type: HabitType;
  targetValue: number; // 1 for binary, target count for count, target minutes for timed
  unit: string; // e.g., 'check', 'pages', 'glasses', 'min'
  timeOfDay: TimeOfDay;
  schedule: HabitSchedule;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type HabitLogStatus = 'completed' | 'partial' | 'rest';

export interface HabitLog {
  id: string; // `${habitId}:${date}`
  habitId: string;
  date: DateString;
  value: number;
  status: HabitLogStatus;
  note?: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface Goal {
  id: string;
  pillarId: string;
  title: string;
  whyStatement: string;
  targetDate?: DateString;
  milestones: Milestone[];
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type Rating1To5 = 1 | 2 | 3 | 4 | 5;

export interface DailyCheckIn {
  date: DateString;
  mood?: Rating1To5;
  energy?: Rating1To5;
  winToday: string;
  frictionToday: string;
  onePercentTweak: string;
  notes: string;
  isGlobalRestDay?: boolean;
  updatedAt: string;
}

export interface WeeklyReview {
  weekStart: DateString; // Monday
  weekEnd: DateString; // Sunday
  topThreeFocus: [string, string, string];
  biggestLesson: string;
  gratitudeNote: string;
  completedAt: string;
  updatedAt: string;
}

export interface ReminderSettings {
  enabled: boolean;
  morningTime: string; // HH:mm (24h)
  afternoonTime: string;
  eveningTime: string;
  nightlyReflectionTime: string;
  weeklyReviewDay: number; // 0 = Sun
  weeklyReviewTime: string;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface UserProfile {
  displayName: string;
  onboardingCompleted: boolean;
  theme: ThemePreference;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectBetterState {
  schemaVersion: 1;
  profile: UserProfile;
  pillars: LifePillar[];
  habits: Habit[];
  habitLogs: Record<string, HabitLog>;
  goals: Goal[];
  checkIns: Record<DateString, DailyCheckIn>;
  weeklyReviews: Record<DateString, WeeklyReview>;
  reminders: ReminderSettings;
  updatedAt: string;
}

export interface StreakSummary {
  currentStreak: number;
  bestStreak: number;
  shieldsAvailable: number;
  shieldsEarnedTotal: number;
  shieldsUsedTotal: number;
  shieldUsedOnDates: DateString[];
  restDates: DateString[];
  rolling14DayRate: number; // 0..1
  totalCompletions: number;
  statusToday: 'completed' | 'partial' | 'rest' | 'pending' | 'unscheduled';
}

export interface DailyBetterScore {
  date: DateString;
  totalScore: number; // 0..100
  habitPoints: number; // 0..70
  reflectionPoints: number; // 0..20
  moodEnergyPoints: number; // 0..10
  scheduledHabitsCount: number;
  completedHabitsEquivalent: number;
  isRestDay: boolean;
  hasReflection: boolean;
  hasMoodEnergy: boolean;
}

export interface HeatmapCell {
  date: DateString;
  score: number;
  level: 0 | 1 | 2 | 3 | 4;
  isRestDay: boolean;
  hasActivity: boolean;
}

export interface PillarBalanceStat {
  pillarId: string;
  pillarName: string;
  color: string;
  identityStatement: string;
  activeHabitsCount: number;
  completionRate: number; // 0..1
  completedDaysCount: number;
  scheduledDaysCount: number;
}

export interface HabitCorrelation {
  habitId: string;
  habitTitle: string;
  pillarId: string;
  completedSampleCount: number;
  missedSampleCount: number;
  avgMoodWhenDone: number | null;
  avgMoodWhenSkipped: number | null;
  moodDelta: number | null;
  avgEnergyWhenDone: number | null;
  avgEnergyWhenSkipped: number | null;
  energyDelta: number | null;
  hasEnoughData: boolean;
}

export interface WeeklySummaryMetrics {
  weekStart: DateString;
  weekEnd: DateString;
  averageBetterScore: number;
  bestDayDate: DateString | null;
  bestDayScore: number;
  habitCompletionRate: number;
  totalHabitCompletions: number;
  reflectionsCompleted: number;
  avgMood: number | null;
  avgEnergy: number | null;
  shieldsUsedThisWeek: number;
  pillarBalance: PillarBalanceStat[];
  strongestHabit: { habitId: string; title: string; rate: number } | null;
  needsCareHabit: { habitId: string; title: string; rate: number } | null;
}

export interface SyncSession {
  supabaseUrl: string;
  supabaseAnonKey: string;
  accessToken?: string;
  refreshToken?: string;
  userId?: string;
  userEmail?: string;
  lastSyncedAt?: string;
}
