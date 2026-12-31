import AsyncStorage from '@react-native-async-storage/async-storage';
import { createInitialState, type ProjectBetterState, type SyncSession } from '@project-better/core';

const STATE_STORAGE_KEY = '@project_better/state_v1';
const SYNC_SESSION_KEY = '@project_better/sync_session_v1';

export async function loadLocalState(): Promise<ProjectBetterState> {
  try {
    const raw = await AsyncStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }
    const parsed = JSON.parse(raw) as ProjectBetterState;
    if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.pillars)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export async function saveLocalState(state: ProjectBetterState): Promise<void> {
  await AsyncStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
}

export async function clearLocalState(): Promise<void> {
  await AsyncStorage.removeItem(STATE_STORAGE_KEY);
}

export async function loadSyncSession(): Promise<SyncSession | null> {
  try {
    const raw = await AsyncStorage.getItem(SYNC_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SyncSession;
  } catch {
    return null;
  }
}

export async function saveSyncSession(session: SyncSession | null): Promise<void> {
  if (!session) {
    await AsyncStorage.removeItem(SYNC_SESSION_KEY);
    return;
  }
  await AsyncStorage.setItem(SYNC_SESSION_KEY, JSON.stringify(session));
}
