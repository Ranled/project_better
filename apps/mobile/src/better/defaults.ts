import type { BetterState, BlockIcon, ScheduleBlock } from './types';

export const STARTER_BLOCKS: ScheduleBlock[] = [
  {
    id: 'routine-hydrate',
    title: 'Hydrate & Morning Stretch',
    note: 'Water, sunlight, and 10m mobility',
    startTime: '06:30',
    durationMinutes: 30,
    icon: 'sun',
    isRoutine: true,
    reminderEnabled: true,
  },
  {
    id: 'routine-workout',
    title: 'Workout & Conditioning',
    note: 'Strength or cardio session',
    startTime: '07:30',
    durationMinutes: 60,
    icon: 'fitness',
    isRoutine: true,
    reminderEnabled: true,
  },
  {
    id: 'routine-deep-work',
    title: 'Deep Work Sprint',
    note: 'Top priority task, phone away',
    startTime: '09:00',
    durationMinutes: 90,
    icon: 'laptop',
    isRoutine: true,
    reminderEnabled: true,
  },
  {
    id: 'routine-lunch-walk',
    title: 'Lunch & Recharge Walk',
    note: 'Fuel up and step outside',
    startTime: '12:30',
    durationMinutes: 45,
    icon: 'restaurant',
    isRoutine: true,
    reminderEnabled: false,
  },
  {
    id: 'routine-afternoon-focus',
    title: 'Afternoon Execution',
    note: 'Messages, tasks, and wrap-up',
    startTime: '14:00',
    durationMinutes: 90,
    icon: 'sparkles',
    isRoutine: true,
    reminderEnabled: false,
  },
  {
    id: 'routine-study',
    title: 'Read & Skill Study',
    note: 'Learn something that compounds',
    startTime: '17:30',
    durationMinutes: 45,
    icon: 'book',
    isRoutine: true,
    reminderEnabled: true,
  },
  {
    id: 'routine-winddown',
    title: 'Wind Down & Plan Tomorrow',
    note: 'Screens off, prep next day',
    startTime: '21:30',
    durationMinutes: 30,
    icon: 'moon',
    isRoutine: true,
    reminderEnabled: true,
  },
];

export const QUICK_ADD_PRESETS: Array<{
  label: string;
  title: string;
  durationMinutes: number;
  icon: BlockIcon;
  startTime: string;
}> = [
  { label: 'Workout', title: 'Workout Session', durationMinutes: 60, icon: 'fitness', startTime: '07:30' },
  { label: 'Deep Work', title: 'Deep Work Block', durationMinutes: 90, icon: 'laptop', startTime: '09:00' },
  { label: 'Study', title: 'Focused Study', durationMinutes: 45, icon: 'book', startTime: '16:00' },
  { label: 'Walk', title: 'Outdoor Walk', durationMinutes: 30, icon: 'walk', startTime: '17:00' },
  { label: 'Hydrate', title: 'Hydration & Break', durationMinutes: 15, icon: 'water', startTime: '11:00' },
  { label: 'Sleep Prep', title: 'Evening Wind Down', durationMinutes: 30, icon: 'moon', startTime: '22:00' },
];

export function createInitialState(): BetterState {
  return {
    version: 2,
    blocks: STARTER_BLOCKS.map((b) => ({ ...b })),
    completions: {},
    bestStreak: 0,
    settings: {
      userName: 'Project: BETTER',
      streakThresholdPct: 50,
      remindersEnabled: false,
    },
  };
}
