import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createId,
  createInitialState,
  getHabitLogKey,
  supabaseSignIn,
  supabaseSignUp,
  syncWithSupabase,
  type DailyCheckIn,
  type DateString,
  type Goal,
  type Habit,
  type HabitSchedule,
  type HabitType,
  type LifePillar,
  type ProjectBetterState,
  type ReminderSettings,
  type SyncSession,
  type ThemePreference,
  type TimeOfDay,
  type WeeklyReview,
} from '@project-better/core';
import { loadLocalState, loadSyncSession, saveLocalState, saveSyncSession } from '../services/storage';
import { scheduleAllReminders } from '../services/notifications';
import { hapticLight, hapticSuccess, hapticTick } from '../services/haptics';

export interface NewHabitInput {
  pillarId: string;
  goalId?: string;
  title: string;
  notes?: string;
  type: HabitType;
  targetValue: number;
  unit: string;
  timeOfDay: TimeOfDay;
  schedule: HabitSchedule;
}

export interface NewGoalInput {
  pillarId: string;
  title: string;
  whyStatement: string;
  targetDate?: DateString;
  milestoneTitles: string[];
}

interface AppStoreContextValue {
  state: ProjectBetterState;
  hydrated: boolean;
  syncSession: SyncSession | null;
  syncBusy: boolean;
  focusedHabitId: string | null;
  setFocusedHabitId: (habitId: string | null) => void;
  updateProfile: (patch: { displayName?: string; theme?: ThemePreference }) => void;
  completeOnboarding: (payload: {
    displayName: string;
    pillars: LifePillar[];
    habits: NewHabitInput[];
    firstGoal?: NewGoalInput | null;
    reminders: ReminderSettings;
  }) => Promise<void>;
  upsertPillar: (pillar: LifePillar) => void;
  deletePillar: (pillarId: string) => void;
  addHabit: (input: NewHabitInput) => Habit;
  updateHabit: (habitId: string, patch: Partial<Omit<Habit, 'id' | 'createdAt'>>) => void;
  archiveHabit: (habitId: string) => void;
  deleteHabit: (habitId: string) => void;
  toggleBinaryHabit: (habitId: string, date: DateString) => void;
  incrementHabitValue: (habitId: string, date: DateString, delta: number) => void;
  setHabitValue: (habitId: string, date: DateString, value: number) => void;
  toggleHabitRestDay: (habitId: string, date: DateString) => void;
  toggleGlobalRestDay: (date: DateString) => void;
  saveDailyCheckIn: (date: DateString, patch: Partial<Omit<DailyCheckIn, 'date' | 'updatedAt'>>) => void;
  addGoal: (input: NewGoalInput) => Goal;
  updateGoal: (goalId: string, patch: Partial<Omit<Goal, 'id' | 'createdAt'>>) => void;
  toggleMilestone: (goalId: string, milestoneId: string) => void;
  addMilestone: (goalId: string, title: string) => void;
  deleteGoal: (goalId: string) => void;
  saveWeeklyReview: (review: Omit<WeeklyReview, 'completedAt' | 'updatedAt'>) => void;
  updateReminders: (reminders: ReminderSettings) => Promise<void>;
  replaceStateFromImport: (imported: ProjectBetterState) => void;
  resetAllData: () => Promise<void>;
  signInCloud: (url: string, anonKey: string, email: string, password: string) => Promise<void>;
  signUpCloud: (
    url: string,
    anonKey: string,
    email: string,
    password: string,
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  syncCloudNow: () => Promise<{ hadRemote: boolean; syncedAt: string }>;
  disconnectCloud: () => Promise<void>;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ProjectBetterState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [syncSession, setSyncSession] = useState<SyncSession | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [focusedHabitId, setFocusedHabitId] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let active = true;
    Promise.all([loadLocalState(), loadSyncSession()]).then(([loadedState, loadedSession]) => {
      if (!active) return;
      setState(loadedState);
      setSyncSession(loadedSession);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const commit = useCallback((updater: (prev: ProjectBetterState) => ProjectBetterState) => {
    setState((prev) => {
      const next = {
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      };
      saveLocalState(next).catch(() => {});
      return next;
    });
  }, []);

  const updateProfile = useCallback(
    (patch: { displayName?: string; theme?: ThemePreference }) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
          updatedAt: now,
        },
      }));
    },
    [commit],
  );

  const completeOnboarding = useCallback(
    async (payload: {
      displayName: string;
      pillars: LifePillar[];
      habits: NewHabitInput[];
      firstGoal?: NewGoalInput | null;
      reminders: ReminderSettings;
    }) => {
      const now = new Date().toISOString();
      let createdGoalId: string | undefined;
      const newGoals: Goal[] = [];

      if (payload.firstGoal && payload.firstGoal.title.trim()) {
        createdGoalId = createId('goal');
        newGoals.push({
          id: createdGoalId,
          pillarId: payload.firstGoal.pillarId,
          title: payload.firstGoal.title.trim(),
          whyStatement: payload.firstGoal.whyStatement.trim(),
          targetDate: payload.firstGoal.targetDate,
          milestones: payload.firstGoal.milestoneTitles
            .map((t) => t.trim())
            .filter(Boolean)
            .map((title) => ({
              id: createId('ms'),
              title,
              completed: false,
            })),
          archived: false,
          createdAt: now,
          updatedAt: now,
        });
      }

      const newHabits: Habit[] = payload.habits.map((h) => ({
        id: createId('hab'),
        pillarId: h.pillarId,
        goalId: h.goalId ?? (createdGoalId && h.pillarId === payload.firstGoal?.pillarId ? createdGoalId : undefined),
        title: h.title.trim(),
        notes: h.notes?.trim() || undefined,
        type: h.type,
        targetValue: Math.max(1, h.targetValue),
        unit: h.unit.trim() || (h.type === 'timed' ? 'min' : 'check'),
        timeOfDay: h.timeOfDay,
        schedule: h.schedule,
        archived: false,
        createdAt: now,
        updatedAt: now,
      }));

      commit((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          displayName: payload.displayName.trim(),
          onboardingCompleted: true,
          updatedAt: now,
        },
        pillars: payload.pillars.map((p, idx) => ({ ...p, sortOrder: idx, updatedAt: now })),
        habits: newHabits,
        goals: newGoals,
        reminders: payload.reminders,
      }));

      await scheduleAllReminders(payload.reminders).catch(() => {});
      await hapticSuccess();
    },
    [commit],
  );

  const upsertPillar = useCallback(
    (pillar: LifePillar) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const exists = prev.pillars.some((p) => p.id === pillar.id);
        const pillars = exists
          ? prev.pillars.map((p) => (p.id === pillar.id ? { ...pillar, updatedAt: now } : p))
          : [...prev.pillars, { ...pillar, sortOrder: prev.pillars.length, createdAt: now, updatedAt: now }];
        return { ...prev, pillars };
      });
    },
    [commit],
  );

  const deletePillar = useCallback(
    (pillarId: string) => {
      commit((prev) => {
        const remaining = prev.pillars.filter((p) => p.id !== pillarId);
        if (remaining.length === 0) return prev;
        const fallbackId = remaining[0]!.id;
        return {
          ...prev,
          pillars: remaining.map((p, idx) => ({ ...p, sortOrder: idx })),
          habits: prev.habits.map((h) => (h.pillarId === pillarId ? { ...h, pillarId: fallbackId } : h)),
          goals: prev.goals.map((g) => (g.pillarId === pillarId ? { ...g, pillarId: fallbackId } : g)),
        };
      });
    },
    [commit],
  );

  const addHabit = useCallback(
    (input: NewHabitInput): Habit => {
      const now = new Date().toISOString();
      const habit: Habit = {
        id: createId('hab'),
        pillarId: input.pillarId,
        goalId: input.goalId,
        title: input.title.trim(),
        notes: input.notes?.trim() || undefined,
        type: input.type,
        targetValue: Math.max(1, input.targetValue),
        unit: input.unit.trim() || (input.type === 'timed' ? 'min' : 'check'),
        timeOfDay: input.timeOfDay,
        schedule: input.schedule,
        archived: false,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
      hapticLight();
      return habit;
    },
    [commit],
  );

  const updateHabit = useCallback(
    (habitId: string, patch: Partial<Omit<Habit, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === habitId ? { ...h, ...patch, updatedAt: now } : h)),
      }));
    },
    [commit],
  );

  const archiveHabit = useCallback(
    (habitId: string) => {
      updateHabit(habitId, { archived: true });
    },
    [updateHabit],
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      commit((prev) => {
        const nextLogs = { ...prev.habitLogs };
        for (const key of Object.keys(nextLogs)) {
          if (key.startsWith(`${habitId}:`)) {
            delete nextLogs[key];
          }
        }
        return {
          ...prev,
          habits: prev.habits.filter((h) => h.id !== habitId),
          habitLogs: nextLogs,
        };
      });
    },
    [commit],
  );

  const toggleBinaryHabit = useCallback(
    (habitId: string, date: DateString) => {
      const key = getHabitLogKey(habitId, date);
      const now = new Date().toISOString();
      let becameCompleted = false;
      commit((prev) => {
        const existing = prev.habitLogs[key];
        const nextLogs = { ...prev.habitLogs };
        if (existing && existing.status === 'completed') {
          delete nextLogs[key];
        } else {
          becameCompleted = true;
          nextLogs[key] = {
            id: key,
            habitId,
            date,
            value: 1,
            status: 'completed',
            updatedAt: now,
          };
        }
        return { ...prev, habitLogs: nextLogs };
      });
      if (becameCompleted) {
        hapticSuccess();
      } else {
        hapticTick();
      }
    },
    [commit],
  );

  const setHabitValue = useCallback(
    (habitId: string, date: DateString, value: number) => {
      const key = getHabitLogKey(habitId, date);
      const now = new Date().toISOString();
      let reachedTarget = false;
      commit((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        const target = habit?.targetValue ?? 1;
        const clamped = Math.max(0, value);
        const nextLogs = { ...prev.habitLogs };

        if (clamped <= 0) {
          delete nextLogs[key];
        } else {
          const completed = clamped >= target;
          if (completed) reachedTarget = true;
          nextLogs[key] = {
            id: key,
            habitId,
            date,
            value: clamped,
            status: completed ? 'completed' : 'partial',
            updatedAt: now,
          };
        }
        return { ...prev, habitLogs: nextLogs };
      });
      if (reachedTarget) {
        hapticSuccess();
      } else {
        hapticTick();
      }
    },
    [commit],
  );

  const incrementHabitValue = useCallback(
    (habitId: string, date: DateString, delta: number) => {
      const key = getHabitLogKey(habitId, date);
      const current = stateRef.current.habitLogs[key];
      const baseValue = current && current.status !== 'rest' ? current.value : 0;
      setHabitValue(habitId, date, baseValue + delta);
    },
    [setHabitValue],
  );

  const toggleHabitRestDay = useCallback(
    (habitId: string, date: DateString) => {
      const key = getHabitLogKey(habitId, date);
      const now = new Date().toISOString();
      commit((prev) => {
        const existing = prev.habitLogs[key];
        const nextLogs = { ...prev.habitLogs };
        if (existing?.status === 'rest') {
          delete nextLogs[key];
        } else {
          nextLogs[key] = {
            id: key,
            habitId,
            date,
            value: 0,
            status: 'rest',
            updatedAt: now,
          };
        }
        return { ...prev, habitLogs: nextLogs };
      });
      hapticLight();
    },
    [commit],
  );

  const toggleGlobalRestDay = useCallback(
    (date: DateString) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const existing = prev.checkIns[date];
        const nextRest = !existing?.isGlobalRestDay;
        const updated: DailyCheckIn = {
          date,
          mood: existing?.mood,
          energy: existing?.energy,
          winToday: existing?.winToday ?? '',
          frictionToday: existing?.frictionToday ?? '',
          onePercentTweak: existing?.onePercentTweak ?? '',
          notes: existing?.notes ?? '',
          isGlobalRestDay: nextRest,
          updatedAt: now,
        };
        return {
          ...prev,
          checkIns: {
            ...prev.checkIns,
            [date]: updated,
          },
        };
      });
      hapticLight();
    },
    [commit],
  );

  const saveDailyCheckIn = useCallback(
    (date: DateString, patch: Partial<Omit<DailyCheckIn, 'date' | 'updatedAt'>>) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const existing = prev.checkIns[date];
        const next: DailyCheckIn = {
          date,
          mood: existing?.mood,
          energy: existing?.energy,
          winToday: existing?.winToday ?? '',
          frictionToday: existing?.frictionToday ?? '',
          onePercentTweak: existing?.onePercentTweak ?? '',
          notes: existing?.notes ?? '',
          isGlobalRestDay: existing?.isGlobalRestDay ?? false,
          ...patch,
          updatedAt: now,
        };
        return {
          ...prev,
          checkIns: {
            ...prev.checkIns,
            [date]: next,
          },
        };
      });
    },
    [commit],
  );

  const addGoal = useCallback(
    (input: NewGoalInput): Goal => {
      const now = new Date().toISOString();
      const goal: Goal = {
        id: createId('goal'),
        pillarId: input.pillarId,
        title: input.title.trim(),
        whyStatement: input.whyStatement.trim(),
        targetDate: input.targetDate,
        milestones: input.milestoneTitles
          .map((t) => t.trim())
          .filter(Boolean)
          .map((title) => ({
            id: createId('ms'),
            title,
            completed: false,
          })),
        archived: false,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({ ...prev, goals: [...prev.goals, goal] }));
      hapticLight();
      return goal;
    },
    [commit],
  );

  const updateGoal = useCallback(
    (goalId: string, patch: Partial<Omit<Goal, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === goalId ? { ...g, ...patch, updatedAt: now } : g)),
      }));
    },
    [commit],
  );

  const toggleMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== goalId) return g;
          return {
            ...g,
            milestones: g.milestones.map((m) =>
              m.id === milestoneId
                ? { ...m, completed: !m.completed, completedAt: !m.completed ? now : undefined }
                : m,
            ),
            updatedAt: now,
          };
        }),
      }));
      hapticSuccess();
    },
    [commit],
  );

  const addMilestone = useCallback(
    (goalId: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                milestones: [...g.milestones, { id: createId('ms'), title: trimmed, completed: false }],
                updatedAt: now,
              }
            : g,
        ),
      }));
      hapticTick();
    },
    [commit],
  );

  const deleteGoal = useCallback(
    (goalId: string) => {
      commit((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== goalId),
        habits: prev.habits.map((h) => (h.goalId === goalId ? { ...h, goalId: undefined } : h)),
      }));
    },
    [commit],
  );

  const saveWeeklyReview = useCallback(
    (review: Omit<WeeklyReview, 'completedAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        weeklyReviews: {
          ...prev.weeklyReviews,
          [review.weekStart]: {
            ...review,
            completedAt: prev.weeklyReviews[review.weekStart]?.completedAt ?? now,
            updatedAt: now,
          },
        },
      }));
      hapticSuccess();
    },
    [commit],
  );

  const updateReminders = useCallback(
    async (reminders: ReminderSettings) => {
      commit((prev) => ({ ...prev, reminders }));
      await scheduleAllReminders(reminders).catch(() => {});
    },
    [commit],
  );

  const replaceStateFromImport = useCallback(
    (imported: ProjectBetterState) => {
      commit(() => imported);
      scheduleAllReminders(imported.reminders).catch(() => {});
      hapticSuccess();
    },
    [commit],
  );

  const resetAllData = useCallback(async () => {
    const fresh = createInitialState();
    setState(fresh);
    await saveLocalState(fresh);
    await scheduleAllReminders({ ...fresh.reminders, enabled: false }).catch(() => {});
  }, []);

  const signInCloud = useCallback(async (url: string, anonKey: string, email: string, password: string) => {
    setSyncBusy(true);
    try {
      const auth = await supabaseSignIn(url, anonKey, email, password);
      const nextSession: SyncSession = {
        supabaseUrl: url.trim(),
        supabaseAnonKey: anonKey.trim(),
        accessToken: auth.accessToken,
        refreshToken: auth.refreshToken,
        userId: auth.userId,
        userEmail: auth.email,
      };
      setSyncSession(nextSession);
      await saveSyncSession(nextSession);
    } finally {
      setSyncBusy(false);
    }
  }, []);

  const signUpCloud = useCallback(async (url: string, anonKey: string, email: string, password: string) => {
    setSyncBusy(true);
    try {
      const res = await supabaseSignUp(url, anonKey, email, password);
      if (res.session) {
        const nextSession: SyncSession = {
          supabaseUrl: url.trim(),
          supabaseAnonKey: anonKey.trim(),
          accessToken: res.session.accessToken,
          refreshToken: res.session.refreshToken,
          userId: res.session.userId,
          userEmail: res.session.email,
        };
        setSyncSession(nextSession);
        await saveSyncSession(nextSession);
      }
      return { needsEmailConfirmation: res.needsEmailConfirmation };
    } finally {
      setSyncBusy(false);
    }
  }, []);

  const syncCloudNow = useCallback(async () => {
    if (!syncSession) {
      throw new Error('Connect a Supabase account first.');
    }
    setSyncBusy(true);
    try {
      const result = await syncWithSupabase(syncSession, stateRef.current);
      setState(result.mergedState);
      await saveLocalState(result.mergedState);
      const updatedSession: SyncSession = {
        ...syncSession,
        lastSyncedAt: result.syncedAt,
      };
      setSyncSession(updatedSession);
      await saveSyncSession(updatedSession);
      await hapticSuccess();
      return { hadRemote: result.hadRemote, syncedAt: result.syncedAt };
    } finally {
      setSyncBusy(false);
    }
  }, [syncSession]);

  const disconnectCloud = useCallback(async () => {
    setSyncSession(null);
    await saveSyncSession(null);
  }, []);

  return (
    <AppStoreContext.Provider
      value={{
        state,
        hydrated,
        syncSession,
        syncBusy,
        focusedHabitId,
        setFocusedHabitId,
        updateProfile,
        completeOnboarding,
        upsertPillar,
        deletePillar,
        addHabit,
        updateHabit,
        archiveHabit,
        deleteHabit,
        toggleBinaryHabit,
        incrementHabitValue,
        setHabitValue,
        toggleHabitRestDay,
        toggleGlobalRestDay,
        saveDailyCheckIn,
        addGoal,
        updateGoal,
        toggleMilestone,
        addMilestone,
        deleteGoal,
        saveWeeklyReview,
        updateReminders,
        replaceStateFromImport,
        resetAllData,
        signInCloud,
        signUpCloud,
        syncCloudNow,
        disconnectCloud,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
