import { enumerateDates } from './dates';
import { createInitialState } from './defaults';
import { calculateDailyBetterScore } from './score';
import { APP_BRAND } from './theme';
import type { DateString, ProjectBetterState } from './types';

export interface ProjectBetterExportBundle {
  app: typeof APP_BRAND.name;
  author: typeof APP_BRAND.author;
  exportedAt: string;
  schemaVersion: 1;
  state: ProjectBetterState;
}

export function exportStateToJson(state: ProjectBetterState, now: Date = new Date()): string {
  const bundle: ProjectBetterExportBundle = {
    app: APP_BRAND.name,
    author: APP_BRAND.author,
    exportedAt: now.toISOString(),
    schemaVersion: 1,
    state,
  };
  return JSON.stringify(bundle, null, 2);
}

export type ImportParseResult =
  | { ok: true; state: ProjectBetterState }
  | { ok: false; error: string };

export function parseAndValidateImportJson(rawText: string): ImportParseResult {
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid backup file: expected a JSON object.' };
    }

    const record = parsed as Record<string, unknown>;
    const candidate = (record.state && typeof record.state === 'object' ? record.state : record) as Record<
      string,
      unknown
    >;

    if (candidate.schemaVersion !== 1) {
      return { ok: false, error: 'Unsupported backup schema version.' };
    }

    if (!Array.isArray(candidate.pillars) || !Array.isArray(candidate.habits) || !Array.isArray(candidate.goals)) {
      return { ok: false, error: 'Backup is missing pillars, habits, or goals arrays.' };
    }

    const fallback = createInitialState();
    const profileObj = (candidate.profile ?? {}) as Record<string, unknown>;
    const remindersObj = (candidate.reminders ?? {}) as Record<string, unknown>;

    const state: ProjectBetterState = {
      schemaVersion: 1,
      profile: {
        displayName: typeof profileObj.displayName === 'string' ? profileObj.displayName : '',
        onboardingCompleted: Boolean(profileObj.onboardingCompleted),
        theme:
          profileObj.theme === 'light' || profileObj.theme === 'dark' || profileObj.theme === 'system'
            ? profileObj.theme
            : 'system',
        createdAt: typeof profileObj.createdAt === 'string' ? profileObj.createdAt : fallback.profile.createdAt,
        updatedAt: typeof profileObj.updatedAt === 'string' ? profileObj.updatedAt : new Date().toISOString(),
      },
      pillars: candidate.pillars as ProjectBetterState['pillars'],
      habits: candidate.habits as ProjectBetterState['habits'],
      habitLogs:
        candidate.habitLogs && typeof candidate.habitLogs === 'object' && !Array.isArray(candidate.habitLogs)
          ? (candidate.habitLogs as ProjectBetterState['habitLogs'])
          : {},
      goals: candidate.goals as ProjectBetterState['goals'],
      checkIns:
        candidate.checkIns && typeof candidate.checkIns === 'object' && !Array.isArray(candidate.checkIns)
          ? (candidate.checkIns as ProjectBetterState['checkIns'])
          : {},
      weeklyReviews:
        candidate.weeklyReviews &&
        typeof candidate.weeklyReviews === 'object' &&
        !Array.isArray(candidate.weeklyReviews)
          ? (candidate.weeklyReviews as ProjectBetterState['weeklyReviews'])
          : {},
      reminders: {
        enabled: typeof remindersObj.enabled === 'boolean' ? remindersObj.enabled : fallback.reminders.enabled,
        morningTime:
          typeof remindersObj.morningTime === 'string'
            ? remindersObj.morningTime
            : fallback.reminders.morningTime,
        afternoonTime:
          typeof remindersObj.afternoonTime === 'string'
            ? remindersObj.afternoonTime
            : fallback.reminders.afternoonTime,
        eveningTime:
          typeof remindersObj.eveningTime === 'string'
            ? remindersObj.eveningTime
            : fallback.reminders.eveningTime,
        nightlyReflectionTime:
          typeof remindersObj.nightlyReflectionTime === 'string'
            ? remindersObj.nightlyReflectionTime
            : fallback.reminders.nightlyReflectionTime,
        weeklyReviewDay:
          typeof remindersObj.weeklyReviewDay === 'number'
            ? remindersObj.weeklyReviewDay
            : fallback.reminders.weeklyReviewDay,
        weeklyReviewTime:
          typeof remindersObj.weeklyReviewTime === 'string'
            ? remindersObj.weeklyReviewTime
            : fallback.reminders.weeklyReviewTime,
      },
      updatedAt: typeof candidate.updatedAt === 'string' ? candidate.updatedAt : new Date().toISOString(),
    };

    return { ok: true, state };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Could not parse JSON: ${err.message}` : 'Could not parse JSON backup.',
    };
  }
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportHistoryToCsv(
  state: ProjectBetterState,
  startDate: DateString,
  endDate: DateString,
): string {
  const header = [
    'date',
    'better_score',
    'habit_points',
    'reflection_points',
    'mood_energy_points',
    'scheduled_habits',
    'completed_equivalent',
    'rest_day',
    'mood_1_to_5',
    'energy_1_to_5',
    'win_today',
    'friction_today',
    'one_percent_tweak',
  ];

  const rows = enumerateDates(startDate, endDate).map((date) => {
    const score = calculateDailyBetterScore(state, date);
    const checkIn = state.checkIns[date];
    return [
      date,
      score.totalScore,
      score.habitPoints,
      score.reflectionPoints,
      score.moodEnergyPoints,
      score.scheduledHabitsCount,
      score.completedHabitsEquivalent,
      score.isRestDay,
      checkIn?.mood ?? '',
      checkIn?.energy ?? '',
      checkIn?.winToday ?? '',
      checkIn?.frictionToday ?? '',
      checkIn?.onePercentTweak ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header.join(','), ...rows].join('\n');
}
