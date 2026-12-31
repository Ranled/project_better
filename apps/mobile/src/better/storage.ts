import AsyncStorage from '@react-native-async-storage/async-storage';
import { createInitialState } from './defaults';
import type { BetterState } from './types';

const STORAGE_KEY = 'better_onepage_schedule_v2';

export async function loadBetterState(): Promise<BetterState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<BetterState>;
    if (!parsed || !Array.isArray(parsed.blocks)) {
      return createInitialState();
    }
    const fallback = createInitialState();
    return {
      version: 2,
      blocks: parsed.blocks,
      completions: parsed.completions && typeof parsed.completions === 'object'
        ? parsed.completions
        : {},
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      settings: {
        userName:
          parsed.settings?.userName && parsed.settings.userName !== 'BETTER'
            ? parsed.settings.userName
            : fallback.settings.userName,
        streakThresholdPct:
          typeof parsed.settings?.streakThresholdPct === 'number'
            ? parsed.settings.streakThresholdPct
            : fallback.settings.streakThresholdPct,
        remindersEnabled: Boolean(parsed.settings?.remindersEnabled),
      },
    };
  } catch {
    return createInitialState();
  }
}

export async function saveBetterState(state: BetterState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore transient storage write errors
  }
}
