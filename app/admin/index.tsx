import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Label, Screen } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, gradients, radius, shadow, spacing } from '@/lib/theme';

type Tile = { icon: keyof typeof Ionicons.glyphMap; title: string; sub: string; href: Href; badge?: number };

export default function AdminHome() {
  const router = useRouter();
  const [stats, setStats] = useState({ members: 0, openPrayers: 0, pendingPayments: 0 });

  useFocusEffect(useCallback(() => {
    Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('prayer_requests').select('*', { count: 'exact', head: true }).eq('status', 'open'),
      supabase.from('ebook_purchases').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    ]).then(([m, p, e]) => setStats({ members: m.count ?? 0, openPrayers: p.count ?? 0, pendingPayments: e.count ?? 0 }));
  }, []));

  const groups: { title: string; tiles: Tile[] }[] = [
    {
      title: 'Content',
      tiles: [
        { icon: 'book', title: 'Daily Devotional', sub: 'Write or schedule', href: '/admin/devotional' },
        { icon: 'school', title: 'Sunday Scriptural Study', sub: 'Weekly outline', href: '/admin/study' },
        { icon: 'albums', title: 'Bulk Upload', sub: '1 month – 1 year at once', href: '/admin/bulk' },
        { icon: 'cloud-upload', title: 'Upload Sermon', sub: 'Audio or video', href: '/admin/sermon' },
        { icon: 'megaphone', title: 'Announcement', sub: 'News & events', href: '/admin/announcement' },
      ],
    },
    {
      title: 'Store & giving',
      tiles: [
        { icon: 'receipt', title: 'Ebook Payments', sub: 'Confirm transfers', href: '/admin/book-payments', badge: stats.pendingPayments },
        { icon: 'library', title: 'Ebook Store', sub: 'Books, prices, sales', href: '/admin/ebooks' },
        { icon: 'card', title: 'Bank Accounts', sub: 'Giving & ebooks', href: '/admin/giving' },
      ],
    },
    {
      title: 'Members',
      tiles: [
        { icon: 'people', title: 'Services & Attendance', sub: 'Check-in & lists', href: '/admin/services' },
        { icon: 'hand-left', title: 'Prayer Requests', sub: 'Pray & update', href: '/admin/prayers', badge: stats.openPrayers },
        { icon: 'settings', title: 'Church Settings', sub: 'YouTube link & contacts', href: '/admin/settings' },
      ],
    },
  ];

  return (
    <AdminOnly>
      <Screen>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
          <Stat n={stats.members} label="Members" icon="people" />
          <Stat n={stats.openPrayers} label="Open prayers" icon="hand-left" />
          <Stat n={stats.pendingPayments} label="To confirm" icon="receipt" />
        </View>

        {groups.map((g) => (
          <View key={g.title}>
            <Label>{g.title}</Label>
            <View style={styles.grid}>
              {g.tiles.map((t) => (
                <Pressable key={t.title} onPress={() => router.push(t.href)} style={({ pressed }) => [styles.tile, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
                  <LinearGradient colors={gradients.gold} style={styles.icon}>
                    <Ionicons name={t.icon} size={22} color={colors.navyDeep} />
                  </LinearGradient>
                  {!!t.badge && <View style={styles.badge}><Text style={styles.badgeText}>{t.badge}</Text></View>}
                  <Text style={styles.title}>{t.title}</Text>
                  <Text style={styles.sub}>{t.sub}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </Screen>
    </AdminOnly>
  );
}

function Stat({ n, label, icon }: { n: number; label: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <LinearGradient colors={gradients.navy} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.stat}>
      <Ionicons name={icon} size={16} color={colors.gold} />
      <Text style={{ color: colors.white, fontSize: 26, fontWeight: '800', marginTop: 4 }}>{n}</Text>
      <Text style={{ color: '#C9D3E3', fontSize: 12 }}>{label}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  stat: { flex: 1, borderRadius: radius.md, padding: spacing.md, ...shadow },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: {
    width: '48.5%', backgroundColor: colors.white, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm + 4,
    borderWidth: 1, borderColor: colors.border, ...shadow, shadowOpacity: 0.05,
  },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  badge: { position: 'absolute', top: 10, right: 10, backgroundColor: colors.danger, borderRadius: 11, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: colors.white, fontWeight: '800', fontSize: 12 },
  title: { color: colors.navy, fontWeight: '800', fontSize: 15 },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
