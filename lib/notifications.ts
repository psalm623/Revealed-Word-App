import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Router } from 'expo-router';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// Show notifications as banners even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Ask permission, get this phone's Expo push token and save it for the signed-in user. */
export async function registerForPush(): Promise<string | null> {
  if (Platform.OS === 'web' || (!Device.isDevice && Platform.OS === 'ios')) return null; // iOS simulators can't receive push

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Devotionals & Sermons',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#C9A227',
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn('Push: no EAS projectId. Run `npx eas init` so this app can get push tokens.');
    return null;
  }

  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    const { error } = await supabase.rpc('register_push_token', { p_token: token, p_platform: Platform.OS });
    if (error) console.warn('Push: could not save token', error.message);
    return token;
  } catch (e: any) {
    console.warn('Push: could not get token', e?.message ?? e);
    return null;
  }
}

/** Stop sending to this phone (call before signing out). */
export async function unregisterPush() {
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await supabase.from('push_tokens').delete().eq('token', token);
  } catch {}
}

/** Open the right screen when a notification is tapped (including the one that launched the app). */
export function handleNotificationTaps(router: Router) {
  const go = (n: Notifications.Notification | undefined) => {
    const url = n?.request.content.data?.url;
    if (typeof url === 'string') router.push(url as any);
  };
  Notifications.getLastNotificationResponseAsync().then((r) => go(r?.notification));
  const sub = Notifications.addNotificationResponseReceivedListener((r) => go(r.notification));
  return () => sub.remove();
}
