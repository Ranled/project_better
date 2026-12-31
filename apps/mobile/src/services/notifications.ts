import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { ReminderSettings } from '@project-better/core';

const ANDROID_CHANNEL_ID = 'project-better-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function parseHHMM(hhmm: string): { hour: number; minute: number } {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const hour = Number.isFinite(hRaw) ? Math.max(0, Math.min(23, hRaw!)) : 8;
  const minute = Number.isFinite(mRaw) ? Math.max(0, Math.min(59, mRaw!)) : 0;
  return { hour, minute };
}

export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Project Better Reminders',
    description: 'Daily routine nudges, nightly reflection, and weekly review reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 180, 120, 180],
    lightColor: '#1F6E55',
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await ensureAndroidNotificationChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleAllReminders(settings: ReminderSettings): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!settings.enabled) return true;

  const granted = await requestNotificationPermission();
  if (!granted) return false;

  const dailyPlan: Array<{ id: string; time: string; title: string; body: string }> = [
    {
      id: 'pb-morning',
      time: settings.morningTime,
      title: 'Morning Routine — Project Better',
      body: 'Start today with 1% momentum. Check off your morning anchors.',
    },
    {
      id: 'pb-afternoon',
      time: settings.afternoonTime,
      title: 'Afternoon Check-in — Project Better',
      body: 'Quick pulse check on your habits and focus block.',
    },
    {
      id: 'pb-evening',
      time: settings.eveningTime,
      title: 'Evening Routine — Project Better',
      body: 'Wind down intentionally and close out your evening habits.',
    },
    {
      id: 'pb-nightly',
      time: settings.nightlyReflectionTime,
      title: '2-Minute Nightly Reflection',
      body: 'Log your mood, energy, today’s win, and tomorrow’s 1% tweak (+30 Better Score pts).',
    },
  ];

  for (const item of dailyPlan) {
    const { hour, minute } = parseHHMM(item.time);
    await Notifications.scheduleNotificationAsync({
      identifier: item.id,
      content: {
        title: item.title,
        body: item.body,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        channelId: ANDROID_CHANNEL_ID,
        hour,
        minute,
      },
    });
  }

  // Weekly Review (expo-notifications weekday: 1 = Sunday .. 7 = Saturday)
  const weeklyTime = parseHHMM(settings.weeklyReviewTime);
  const expoWeekday = ((settings.weeklyReviewDay % 7) + 7) % 7 + 1;
  await Notifications.scheduleNotificationAsync({
    identifier: 'pb-weekly-review',
    content: {
      title: 'Sunday Weekly Review — Project Better',
      body: 'Review your week’s Better Score, pillar balance, and set next week’s Top 3 priorities.',
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      channelId: ANDROID_CHANNEL_ID,
      weekday: expoWeekday,
      hour: weeklyTime.hour,
      minute: weeklyTime.minute,
    },
  });

  return true;
}
