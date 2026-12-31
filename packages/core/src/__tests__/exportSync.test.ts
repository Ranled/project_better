import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  exportHistoryToCsv,
  exportStateToJson,
  getHabitLogKey,
  mergeProjectBetterStates,
  parseAndValidateImportJson,
} from '../index';

describe('Export, Import & Local-First Sync Merge', () => {
  it('exports and imports JSON backup losslessly and rejects invalid JSON', () => {
    const state = createInitialState(new Date('2026-11-01T08:00:00.000Z'));
    state.profile.displayName = 'Raian';
    state.profile.onboardingCompleted = true;

    const json = exportStateToJson(state);
    expect(json).toContain('PROJECT BETTER');
    expect(json).toContain('Raian Lee D. Vallejo');

    const parsed = parseAndValidateImportJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.profile.displayName).toBe('Raian');
      expect(parsed.state.profile.onboardingCompleted).toBe(true);
      expect(parsed.state.pillars).toHaveLength(5);
    }

    const bad = parseAndValidateImportJson('{ "schemaVersion": 99 }');
    expect(bad.ok).toBe(false);
  });

  it('exports RFC-4180 CSV with escaped reflection text', () => {
    const state = createInitialState(new Date('2026-11-01T08:00:00.000Z'));
    state.checkIns['2026-11-01'] = {
      date: '2026-11-01',
      mood: 5,
      energy: 4,
      winToday: 'Finished "deep work", felt great',
      frictionToday: '',
      onePercentTweak: 'Sleep 15m earlier',
      notes: '',
      updatedAt: '2026-11-01T21:00:00.000Z',
    };

    const csv = exportHistoryToCsv(state, '2026-11-01', '2026-11-01');
    const lines = csv.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('"Finished ""deep work"", felt great"');
  });

  it('merges Android and Web offline edits without losing either device’s logs', () => {
    const base = createInitialState(new Date('2026-11-01T08:00:00.000Z'));

    const mobileState = structuredClone(base);
    mobileState.habitLogs[getHabitLogKey('h1', '2026-11-01')] = {
      id: getHabitLogKey('h1', '2026-11-01'),
      habitId: 'h1',
      date: '2026-11-01',
      value: 1,
      status: 'completed',
      updatedAt: '2026-11-01T09:00:00.000Z',
    };

    const webState = structuredClone(base);
    webState.checkIns['2026-11-01'] = {
      date: '2026-11-01',
      mood: 4,
      energy: 4,
      winToday: 'Synced cleanly',
      frictionToday: '',
      onePercentTweak: '',
      notes: '',
      updatedAt: '2026-11-01T21:00:00.000Z',
    };

    const merged = mergeProjectBetterStates(mobileState, webState);
    expect(merged.habitLogs[getHabitLogKey('h1', '2026-11-01')]?.status).toBe('completed');
    expect(merged.checkIns['2026-11-01']?.winToday).toBe('Synced cleanly');
  });
});
