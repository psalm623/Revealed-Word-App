import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Card, H2, Label, Logo, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { refreshNew, useNewCounts } from '@/lib/newBadges';
import { Announcement, Devotional, fmtDate, Sermon, supabase, today } from '@/lib/supabase';
import { colors, gradients, radius, shadow, spacing } from '@/lib/theme';

export default function Home() {
  const router = useRouter();
  const { profile } = useAuth();
  const [devo, setDevo] = useState<Devotional | null>(null);
  const [sermon, setSermon] = useState<Sermon | null>(null);
  const [news, setNews] = useState<Announcement[]>([]);
  const fresh = useNewCounts();

  useFocusEffect(
    useCallback(() => {
      refreshNew().catch(() => {});
      supabase.from('devotionals').select('*').eq('date', today()).maybeSingle().then(({ data }) => setDevo(data));
      supabase.from('sermons').select('*').order('preached_on', { ascending: false }).limit(1).maybeSingle().then(({ data }) => setSermon(data));
      supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(3).then(({ data }) => setNews(data ?? []));
    }, []),
  );

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = profile?.full_name?.split(' ')[0] ?? 'Beloved';
  const dateLine = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <Screen>
      <LinearGradient colors={gradients.navy} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.date}>{dateLine.toUpperCase()}</Text>
          <Text style={styles.greet}>{greeting},</Text>
          <Text style={styles.name}>{firstName} 👋</Text>
          <Text style={styles.verse}>"Thy word is a lamp unto my feet, and a light unto my path." — Ps 119:105</Text>
        </View>
        <Logo size={74} />
      </LinearGradient>

      <View style={styles.quickRow}>
        <Quick icon="heart" label="Give" onPress={() => router.push('/give')} />
        <Quick icon="library" label="Ebooks" badge={fresh.ebooks} onPress={() => router.push('/store')} />
        <Quick icon="checkmark-done" label="Attendance" onPress={() => router.push('/attendance')} />
        <Quick icon="hand-left" label="Prayer" onPress={() => router.push('/prayer')} />
        <Quick icon="school" label="Sunday Study" onPress={() => router.push('/study')} />
        <Quick icon="calendar" label="Events" badge={fresh.announcements} onPress={() => router.push('/announcements')} />
      </View>

      <Label>Today's Devotional</Label>
      {devo ? (
        <Pressable onPress={() => router.push(`/devotional/${devo.id}`)} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
          <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.devo}>
            <Ionicons name="book" size={22} color={colors.navyDeep} />
            <Text style={styles.devoTitle}>{devo.title}</Text>
            {devo.scripture_ref && <Text style={styles.devoRef}>{devo.scripture_ref}</Text>}
            <Text style={styles.devoBody} numberOfLines={3}>{devo.body}</Text>
            <Text style={styles.devoCta}>Read today's word  →</Text>
          </LinearGradient>
        </Pressable>
      ) : (
        <Card><Body muted>Today's devotional hasn't been posted yet. Check back soon. 🙏</Body></Card>
      )}

      {sermon && (
        <>
          <View style={styles.labelRow}>
            <Label>Latest Sermon</Label>
            {fresh.sermons > 0 && <NewPill text={fresh.sermons > 1 ? `${fresh.sermons} NEW` : 'NEW'} />}
          </View>
          <Card onPress={() => router.push(`/sermon/${sermon.id}`)} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <LinearGradient colors={gradients.navy} style={styles.playIcon}>
              <Ionicons name={sermon.media_type === 'video' ? 'play' : 'headset'} size={24} color={colors.goldLight} />
            </LinearGradient>
            <View style={{ marginLeft: spacing.md, flex: 1 }}>
              <H2>{sermon.title}</H2>
              <Body muted>{[sermon.preacher, fmtDate(sermon.preached_on)].filter(Boolean).join(' · ')}</Body>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.gold} />
          </Card>
        </>
      )}

      {news.length > 0 && (
        <View style={styles.labelRow}>
          <Label>Announcements</Label>
          {fresh.announcements > 0 && <NewPill text={fresh.announcements > 1 ? `${fresh.announcements} NEW` : 'NEW'} />}
        </View>
      )}
      {news.map((n) => (
        <Card key={n.id} onPress={() => router.push('/announcements')} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.newsDot}><Ionicons name="megaphone" size={18} color={colors.goldDark} /></View>
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <H2>{n.title}</H2>
            {n.event_date && <Body muted>{fmtDate(n.event_date)}</Body>}
          </View>
        </Card>
      ))}
    </Screen>
  );
}

function NewPill({ text }: { text: string }) {
  return <View style={styles.pill}><Text style={styles.pillText}>{text}</Text></View>;
}

function Quick({ icon, label, badge, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; badge?: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quick, { transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
      <LinearGradient colors={gradients.gold} style={styles.quickIcon}>
        <Ionicons name={icon} size={22} color={colors.navyDeep} />
      </LinearGradient>
      {!!badge && <View style={styles.badge}><Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text></View>}
      <Text style={styles.quickText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadow },
  date: { color: colors.gold, fontSize: 11, letterSpacing: 1.5, fontWeight: '700' },
  greet: { color: '#C9D3E3', fontSize: 15, marginTop: 6 },
  name: { color: colors.white, fontSize: 26, fontWeight: '800' },
  verse: { color: colors.goldLight, fontSize: 12, fontStyle: 'italic', marginTop: 10, marginRight: 8, lineHeight: 17, opacity: 0.9 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm, marginBottom: spacing.md },
  quick: { width: '31.5%', backgroundColor: colors.white, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.border, ...shadow, shadowOpacity: 0.06 },
  quickIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  quickText: { color: colors.navy, marginTop: 8, fontWeight: '700', fontSize: 13 },
  devo: { borderRadius: radius.md, padding: spacing.lg, marginBottom: spacing.md, ...shadow },
  devoTitle: { color: colors.navyDeep, fontSize: 21, fontWeight: '800', marginTop: 8 },
  devoRef: { color: colors.navy, fontWeight: '700', marginTop: 2, opacity: 0.8 },
  devoBody: { color: colors.navyDeep, marginTop: 8, lineHeight: 21, opacity: 0.85 },
  devoCta: { color: colors.navyDeep, fontWeight: '800', marginTop: 12 },
  playIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pill: { backgroundColor: colors.gold, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginTop: spacing.md, marginBottom: spacing.sm },
  pillText: { color: colors.navyDeep, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  badge: { position: 'absolute', top: 8, right: '24%', minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: '#D64545', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  newsDot: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FBF1D3', alignItems: 'center', justifyContent: 'center' },
});
