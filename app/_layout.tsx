import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Loading } from '@/components/ui';
import { AuthProvider, useAuth } from '@/lib/auth';
import { handleNotificationTaps, registerForPush } from '@/lib/notifications';
import { refreshNew } from '@/lib/newBadges';
import { applyReminders } from '@/lib/reminders';
import { colors } from '@/lib/theme';

function Gate() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === '(auth)';
    if (!session && !inAuth) router.replace('/(auth)/sign-in');
    else if (session && inAuth) router.replace('/(tabs)');
  }, [session, loading, segments]);

  // Register this phone for push once signed in; open the right screen when a notification is tapped.
  // Then schedule the on-phone daily reminders (these work without Firebase).
  useEffect(() => {
    if (session) registerForPush().finally(() => applyReminders().catch(() => {}));
  }, [session?.user.id]);
  // Keep the "new" badges fresh whenever the app comes back to the foreground.
  useEffect(() => {
    if (!session) return;
    refreshNew().catch(() => {});
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refreshNew().catch(() => {}); });
    return () => sub.remove();
  }, [session?.user.id]);
  useEffect(() => (session ? handleNotificationTaps(router) : undefined), [!!session]);

  if (loading) return <Loading />;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.navyDeep },
        headerShadowVisible: false,
        headerTintColor: colors.goldLight,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.cream },
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="devotional/[id]" options={{ title: 'Devotional' }} />
      <Stack.Screen name="study/[id]" options={{ title: 'Sunday Scriptural Study' }} />
      <Stack.Screen name="sermon/[id]" options={{ title: 'Sermon' }} />
      <Stack.Screen name="attendance" options={{ title: 'Mark Attendance' }} />
      <Stack.Screen name="prayer" options={{ title: 'Prayer Requests' }} />
      <Stack.Screen name="announcements" options={{ title: 'Announcements & Events' }} />
      <Stack.Screen name="admin/index" options={{ title: 'Admin Dashboard' }} />
      <Stack.Screen name="admin/devotional" options={{ title: 'Devotional Editor' }} />
      <Stack.Screen name="admin/study" options={{ title: 'Sunday Scriptural Study' }} />
      <Stack.Screen name="admin/bulk" options={{ title: 'Bulk Upload' }} />
      <Stack.Screen name="admin/giving" options={{ title: 'Bank Accounts' }} />
      <Stack.Screen name="admin/book-payments" options={{ title: 'Ebook Payments' }} />
      <Stack.Screen name="admin/settings" options={{ title: 'Church Settings' }} />
      <Stack.Screen name="admin/ebooks" options={{ title: 'Ebook Store' }} />
      <Stack.Screen name="give" options={{ title: 'Give' }} />
      <Stack.Screen name="store" options={{ title: 'Ebook Store' }} />
      <Stack.Screen name="admin/sermon" options={{ title: 'Upload Sermon' }} />
      <Stack.Screen name="admin/announcement" options={{ title: 'New Announcement' }} />
      <Stack.Screen name="admin/services" options={{ title: 'Services & Attendance' }} />
      <Stack.Screen name="admin/prayers" options={{ title: 'Prayer Requests' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Gate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
