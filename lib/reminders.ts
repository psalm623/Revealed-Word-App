import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Reminders scheduled on the phone itself, so they work with no Firebase or server. */
export type ReminderPrefs = { enabled: boolean; hour: number; minute: number; sunday: boolean };
export const DEFAULT_PREFS: ReminderPrefs = { enabled: true, hour: 6, minute: 0, sunday: true };
const KEY = 'reminder-prefs';

export async function loadReminderPrefs(): Promise<ReminderPrefs> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Daily reminders',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#C9A227',
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  return status === 'granted';
}

/** Save the prefs and (re)schedule. Returns false if notifications are not allowed. */
export async function applyReminders(prefs?: ReminderPrefs): Promise<boolean> {
  const p = prefs ?? (await loadReminderPrefs());
  if (prefs) await AsyncStorage.setItem(KEY, JSON.stringify(prefs));
  if (Platform.OS === 'web') return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!p.enabled && !p.sunday) return true;
  if (!(await ensurePermission())) return false;

  if (p.enabled) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Today's devotional is ready 🙏", body: 'Take a few minutes with the Word this morning.', data: { url: '/devotionals' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: p.hour, minute: p.minute, channelId: 'reminders' },
    });
  }
  if (p.sunday) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Sunday Scriptural Study', body: "Read today's outline and remember to mark your attendance.", data: { url: '/study' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 7, minute: 0, channelId: 'reminders' },
    });
  }
  return true;
}

export const fmtTime = (h: number, m: number) =>
  `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
