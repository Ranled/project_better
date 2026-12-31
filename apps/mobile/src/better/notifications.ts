import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { ScheduleBlock } from './types';
import { formatTime12h, parseMinutes } from './utils';

const BETTER_CHANNEL_ID = 'better-daily-routine';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(BETTER_CHANNEL_ID, {
    name: 'Project: BETTER Daily Routine',
    description: 'Schedule reminders to keep your daily streak alive',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 160, 100, 160],
    lightColor: '#003AA8',
  });
}

export async function syncBetterNotifications(
  blocks: ScheduleBlock[],
  enabled: boolean
): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!enabled) return true;

    await ensureChannel();
    const perms = await Notifications.getPermissionsAsync();
    let granted = perms.granted;
    if (!granted) {
      const req = await Notifications.requestPermissionsAsync();
      granted = req.granted;
    }
    if (!granted) return false;

    const scheduled = blocks.filter((b) => b.isRoutine && b.reminderEnabled);
    const targets = scheduled.length > 0 ? scheduled : blocks.filter((b) => b.isRoutine).slice(0, 3);

    for (const block of targets) {
      const mins = parseMinutes(block.startTime);
      const hour = Math.floor(mins / 60);
      const minute = mins % 60;
      await Notifications.scheduleNotificationAsync({
        identifier: `better-block-${block.id}`,
        content: {
          title: `Project: BETTER · ${block.title}`,
          body: `${formatTime12h(block.startTime)} — Stay consistent and keep your streak going.`,
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          channelId: BETTER_CHANNEL_ID,
          hour,
          minute,
        },
      });
    }
    return true;
  } catch {
    return false;
  }
}
