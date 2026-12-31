import type { ProjectBetterState, SyncSession } from './types';

function isNewer(candidateIso: string, baselineIso: string): boolean {
  const a = Date.parse(candidateIso);
  const b = Date.parse(baselineIso);
  if (Number.isNaN(a)) return false;
  if (Number.isNaN(b)) return true;
  return a > b;
}

function mergeById<T extends { id: string; updatedAt: string }>(local: T[], remote: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of local) {
    map.set(item.id, item);
  }
  for (const item of remote) {
    const existing = map.get(item.id);
    if (!existing || isNewer(item.updatedAt, existing.updatedAt)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

function mergeRecordByUpdatedAt<T extends { updatedAt: string }>(
  local: Record<string, T>,
  remote: Record<string, T>,
): Record<string, T> {
  const merged: Record<string, T> = { ...local };
  for (const [key, item] of Object.entries(remote)) {
    const existing = merged[key];
    if (!existing || isNewer(item.updatedAt, existing.updatedAt)) {
      merged[key] = item;
    }
  }
  return merged;
}

/**
 * Deterministic entity-level last-write-wins merge for local-first Web <-> Mobile sync.
 * Ensures habits logged on Android and reflections written on Web merge cleanly without data loss.
 */
export function mergeProjectBetterStates(
  local: ProjectBetterState,
  remote: ProjectBetterState,
): ProjectBetterState {
  const remoteIsNewerRoot = isNewer(remote.updatedAt, local.updatedAt);

  return {
    schemaVersion: 1,
    profile: isNewer(remote.profile.updatedAt, local.profile.updatedAt)
      ? {
          ...remote.profile,
          onboardingCompleted: local.profile.onboardingCompleted || remote.profile.onboardingCompleted,
        }
      : {
          ...local.profile,
          onboardingCompleted: local.profile.onboardingCompleted || remote.profile.onboardingCompleted,
        },
    pillars: mergeById(local.pillars, remote.pillars).sort((a, b) => a.sortOrder - b.sortOrder),
    habits: mergeById(local.habits, remote.habits),
    habitLogs: mergeRecordByUpdatedAt(local.habitLogs, remote.habitLogs),
    goals: mergeById(local.goals, remote.goals),
    checkIns: mergeRecordByUpdatedAt(local.checkIns, remote.checkIns),
    weeklyReviews: mergeRecordByUpdatedAt(local.weeklyReviews, remote.weeklyReviews),
    reminders: remoteIsNewerRoot ? remote.reminders : local.reminders,
    updatedAt: remoteIsNewerRoot ? remote.updatedAt : local.updatedAt,
  };
}

export interface SupabaseAuthResult {
  accessToken: string;
  refreshToken?: string;
  userId: string;
  email: string;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

/**
 * Lightweight, zero-dependency Supabase Auth + Snapshot Sync adapter.
 * Uses standard `fetch` so it runs identically on Android (React Native) and Web.
 */
export async function supabaseSignIn(
  supabaseUrl: string,
  supabaseAnonKey: string,
  email: string,
  password: string,
): Promise<SupabaseAuthResult> {
  const baseUrl = normalizeBaseUrl(supabaseUrl);
  const res = await fetch(`${baseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: supabaseAnonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: email.trim(), password }),
  });

  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      (typeof data.error_description === 'string' && data.error_description) ||
      (typeof data.msg === 'string' && data.msg) ||
      'Sign in failed. Check your email, password, and Supabase URL/key.';
    throw new Error(message);
  }

  const user = (data.user ?? {}) as Record<string, unknown>;
  return {
    accessToken: String(data.access_token ?? ''),
    refreshToken: typeof data.refresh_token === 'string' ? data.refresh_token : undefined,
    userId: String(user.id ?? ''),
    email: String(user.email ?? email.trim()),
  };
}

export async function supabaseSignUp(
  supabaseUrl: string,
  supabaseAnonKey: string,
  email: string,
  password: string,
): Promise<{ session: SupabaseAuthResult | null; needsEmailConfirmation: boolean }> {
  const baseUrl = normalizeBaseUrl(supabaseUrl);
  const res = await fetch(`${baseUrl}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      apikey: supabaseAnonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: email.trim(), password }),
  });

  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      (typeof data.error_description === 'string' && data.error_description) ||
      (typeof data.msg === 'string' && data.msg) ||
      'Sign up failed.';
    throw new Error(message);
  }

  const accessToken = typeof data.access_token === 'string' ? data.access_token : '';
  const user = (data.user ?? data) as Record<string, unknown>;
  if (!accessToken) {
    return { session: null, needsEmailConfirmation: true };
  }

  return {
    needsEmailConfirmation: false,
    session: {
      accessToken,
      refreshToken: typeof data.refresh_token === 'string' ? data.refresh_token : undefined,
      userId: String(user.id ?? ''),
      email: String(user.email ?? email.trim()),
    },
  };
}

export async function syncWithSupabase(
  session: SyncSession,
  localState: ProjectBetterState,
): Promise<{ mergedState: ProjectBetterState; syncedAt: string; hadRemote: boolean }> {
  if (!session.supabaseUrl || !session.supabaseAnonKey || !session.accessToken || !session.userId) {
    throw new Error('Supabase session is incomplete. Please sign in first.');
  }

  const baseUrl = normalizeBaseUrl(session.supabaseUrl);
  const headers: Record<string, string> = {
    apikey: session.supabaseAnonKey,
    Authorization: `Bearer ${session.accessToken}`,
    'Content-Type': 'application/json',
  };

  // 1. Pull remote snapshot
  const getRes = await fetch(
    `${baseUrl}/rest/v1/project_better_snapshots?user_id=eq.${encodeURIComponent(session.userId)}&select=payload,updated_at`,
    { method: 'GET', headers },
  );

  if (!getRes.ok) {
    throw new Error(`Could not pull cloud snapshot (HTTP ${getRes.status}). Make sure supabase/schema.sql has been applied.`);
  }

  const rows = (await getRes.json()) as Array<{ payload?: ProjectBetterState }>;
  const remoteState = rows[0]?.payload;
  const hadRemote = Boolean(remoteState && remoteState.schemaVersion === 1);

  // 2. Merge local & remote deterministically
  const mergedState = hadRemote && remoteState
    ? mergeProjectBetterStates(localState, remoteState)
    : localState;

  const syncedAt = new Date().toISOString();

  // 3. Push merged snapshot back via upsert
  const upsertRes = await fetch(`${baseUrl}/rest/v1/project_better_snapshots`, {
    method: 'POST',
    headers: {
      ...headers,
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      user_id: session.userId,
      schema_version: 1,
      payload: mergedState,
      client_updated_at: syncedAt,
    }),
  });

  if (!upsertRes.ok) {
    throw new Error(`Could not push cloud snapshot (HTTP ${upsertRes.status}).`);
  }

  return { mergedState, syncedAt, hadRemote };
}
