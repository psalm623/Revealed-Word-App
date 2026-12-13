import { Ionicons } from '@expo/vector-icons';
import { Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Card, H2, Label, Screen, FeatureCard } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

const tiles: { icon: keyof typeof Ionicons.glyphMap; title: string; sub: string; href: Href }[] = [
  { icon: 'book', title: 'Daily Devotional', sub: 'Write or schedule devotionals', href: '/admin/devotional' },
  { icon: 'school', title: 'Sunday Study Outline', sub: 'Create the weekly outline', href: '/admin/study' },
  { icon: 'cloud-upload', title: 'Upload Sermon', sub: 'Audio or video', href: '/admin/sermon' },
  { icon: 'megaphone', title: 'Announcement', sub: 'Post news & events', href: '/admin/announcement' },
  { icon: 'people', title: 'Services & Attendance', sub: 'Open check-in, view who came', href: '/admin/services' },
  { icon: 'hand-left', title: 'Prayer Requests', sub: 'Pray and update status', href: '/admin/prayers' },
];

export default function AdminHome() {
  const router = useRouter();
  const [stats, setStats] = useState({ members: 0, openPrayers: 0 });

  useFocusEffect(useCallback(() => {
    Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('prayer_requests').select('*', { count: 'exact', head: true }).eq('status', 'open'),
    ]).then(([m, p]) => setStats({ members: m.count ?? 0, openPrayers: p.count ?? 0 }));
  }, []));

  return (
    <AdminOnly>
      <Screen>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <FeatureCard style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ color: colors.gold, fontSize: 28, fontWeight: '800' }}>{stats.members}</Text>
            <Text style={{ color: colors.white }}>Members</Text>
          </FeatureCard>
          <FeatureCard style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ color: colors.gold, fontSize: 28, fontWeight: '800' }}>{stats.openPrayers}</Text>
            <Text style={{ color: colors.white }}>Open prayers</Text>
          </FeatureCard>
        </View>
        <Label>Manage</Label>
        {tiles.map((t) => (
          <Card key={t.title} onPress={() => router.push(t.href)} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name={t.icon} size={28} color={colors.gold} />
            <View style={{ marginLeft: spacing.md, flex: 1 }}>
              <H2>{t.title}</H2>
              <Text style={{ color: colors.muted }}>{t.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Card>
        ))}
      </Screen>
    </AdminOnly>
  );
}
