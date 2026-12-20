import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useNewCounts } from '@/lib/newBadges';
import { colors } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: IconName) => ({ color, size }: { color: string; size: number }) => <Ionicons name={name} color={color} size={size} />;

export default function TabsLayout() {
  const fresh = useNewCounts();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.navyDeep },
        headerTintColor: colors.goldLight,
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: '#9AA7BD',
        tabBarStyle: { backgroundColor: colors.navyDeep, borderTopWidth: 2, borderTopColor: colors.gold, height: Platform.OS === 'ios' ? 88 : 66, paddingTop: 6, paddingBottom: Platform.OS === 'ios' ? 28 : 8 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        headerShadowVisible: false,
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.cream },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', headerTitle: 'Revealed Word', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="devotionals" options={{ title: 'Devotional', tabBarIcon: icon('book') }} />
      <Tabs.Screen name="study" options={{ title: 'Sunday Study', headerTitle: 'Sunday Scriptural Study', tabBarIcon: icon('school') }} />
      <Tabs.Screen name="sermons" options={{ title: 'Sermons', tabBarIcon: icon('play-circle'), tabBarBadge: fresh.sermons || undefined, tabBarBadgeStyle: { backgroundColor: colors.gold, color: colors.navyDeep, fontWeight: '800' } }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('menu'), tabBarBadge: fresh.announcements + fresh.ebooks || undefined, tabBarBadgeStyle: { backgroundColor: colors.gold, color: colors.navyDeep, fontWeight: '800' } }} />
    </Tabs>
  );
}
