import type {
  HabitSchedule,
  HabitType,
  LifePillar,
  PillarIcon,
  ProjectBetterState,
  ReminderSettings,
  TimeOfDay,
} from './types';

let idCounter = 0;

export function createId(prefix: string): string {
  idCounter = (idCounter + 1) % 100000;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}_${rand}`;
}

export interface DefaultPillarSeed {
  id: string;
  name: string;
  identityStatement: string;
  color: string;
  icon: PillarIcon;
  sortOrder: number;
}

export const DEFAULT_PILLAR_SEEDS: DefaultPillarSeed[] = [
  {
    id: 'pillar_health',
    name: 'Health & Body',
    identityStatement: 'I am becoming someone who treats energy and movement as non-negotiable.',
    color: '#1F6E55',
    icon: 'heart-pulse',
    sortOrder: 0,
  },
  {
    id: 'pillar_mind',
    name: 'Mind & Focus',
    identityStatement: 'I am becoming someone who protects deep attention and learns every day.',
    color: '#3B6988',
    icon: 'brain',
    sortOrder: 1,
  },
  {
    id: 'pillar_craft',
    name: 'Craft & Career',
    identityStatement: 'I am becoming someone who ships meaningful work with discipline.',
    color: '#B86B2B',
    icon: 'briefcase',
    sortOrder: 2,
  },
  {
    id: 'pillar_relationships',
    name: 'Relationships',
    identityStatement: 'I am becoming someone who shows up warmly and intentionally for the people I love.',
    color: '#A6535E',
    icon: 'users',
    sortOrder: 3,
  },
  {
    id: 'pillar_character',
    name: 'Character & Growth',
    identityStatement: 'I am becoming someone who reflects honestly and keeps promises to myself.',
    color: '#6E5A8A',
    icon: 'compass',
    sortOrder: 4,
  },
];

export interface StarterHabitTemplate {
  key: string;
  pillarId: string;
  title: string;
  type: HabitType;
  targetValue: number;
  unit: string;
  timeOfDay: TimeOfDay;
  schedule: HabitSchedule;
}

export const STARTER_HABIT_TEMPLATES: StarterHabitTemplate[] = [
  {
    key: 'hydrate',
    pillarId: 'pillar_health',
    title: 'Drink Water',
    type: 'count',
    targetValue: 8,
    unit: 'glasses',
    timeOfDay: 'anytime',
    schedule: { kind: 'daily' },
  },
  {
    key: 'morning_move',
    pillarId: 'pillar_health',
    title: 'Morning Movement or Workout',
    type: 'timed',
    targetValue: 30,
    unit: 'min',
    timeOfDay: 'morning',
    schedule: { kind: 'weekly_quota', daysPerWeek: 5 },
  },
  {
    key: 'deep_work',
    pillarId: 'pillar_craft',
    title: 'Deep Focus Session',
    type: 'timed',
    targetValue: 45,
    unit: 'min',
    timeOfDay: 'morning',
    schedule: { kind: 'weekdays', days: [1, 2, 3, 4, 5] },
  },
  {
    key: 'read_pages',
    pillarId: 'pillar_mind',
    title: 'Read Non-Fiction or Study',
    type: 'count',
    targetValue: 15,
    unit: 'pages',
    timeOfDay: 'evening',
    schedule: { kind: 'daily' },
  },
  {
    key: 'meditate',
    pillarId: 'pillar_mind',
    title: 'Mindful Breathing / Stillness',
    type: 'timed',
    targetValue: 10,
    unit: 'min',
    timeOfDay: 'morning',
    schedule: { kind: 'daily' },
  },
  {
    key: 'reach_out',
    pillarId: 'pillar_relationships',
    title: 'Check In with Someone I Care About',
    type: 'binary',
    targetValue: 1,
    unit: 'check',
    timeOfDay: 'afternoon',
    schedule: { kind: 'weekly_quota', daysPerWeek: 4 },
  },
  {
    key: 'digital_sunset',
    pillarId: 'pillar_character',
    title: 'Phone Away 30m Before Sleep',
    type: 'binary',
    targetValue: 1,
    unit: 'check',
    timeOfDay: 'evening',
    schedule: { kind: 'daily' },
  },
  {
    key: 'plan_top3',
    pillarId: 'pillar_craft',
    title: 'Define Tomorrow’s Top 3 Priorities',
    type: 'binary',
    targetValue: 1,
    unit: 'check',
    timeOfDay: 'evening',
    schedule: { kind: 'daily' },
  },
];

export const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: true,
  morningTime: '07:30',
  afternoonTime: '13:30',
  eveningTime: '19:30',
  nightlyReflectionTime: '21:00',
  weeklyReviewDay: 0, // Sunday
  weeklyReviewTime: '18:00',
};

export function createDefaultPillars(isoNow: string): LifePillar[] {
  return DEFAULT_PILLAR_SEEDS.map((seed) => ({
    ...seed,
    createdAt: isoNow,
    updatedAt: isoNow,
  }));
}

export function createInitialState(now: Date = new Date()): ProjectBetterState {
  const isoNow = now.toISOString();
  return {
    schemaVersion: 1,
    profile: {
      displayName: '',
      onboardingCompleted: false,
      theme: 'system',
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    pillars: createDefaultPillars(isoNow),
    habits: [],
    habitLogs: {},
    goals: [],
    checkIns: {},
    weeklyReviews: {},
    reminders: { ...DEFAULT_REMINDERS },
    updatedAt: isoNow,
  };
}

export function getHabitLogKey(habitId: string, date: string): string {
  return `${habitId}:${date}`;
}
