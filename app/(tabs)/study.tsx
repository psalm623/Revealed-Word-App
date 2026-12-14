import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Card, DateBadge, Empty, Label } from '@/components/ui';
import { fmtDate, StudyOutline, supabase, today } from '@/lib/supabase';
import { colors, gradients, radius, shadow, spacing } from '@/lib/theme';

export default function Study() {
  const router = useRouter();
  const [items, setItems] = useState<StudyOutline[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    // This Sunday (or the latest past one) first; future outlines stay hidden until their week.
    const d = new Date();
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
    const upcomingSunday = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const { data } = await supabase.from('study_outlines').select('*').lte('study_date', upcomingSunday)
      .order('study_date', { ascending: false }).limit(52);
    setItems(data ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const [current, ...past] = items;

  return (
    <FlatList
      style={{ backgroundColor: colors.cream }}
      contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}
      data={past}
      keyExtractor={(i) => i.id}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={current ? (
        <>
          <Pressable onPress={() => router.push(`/study/${current.id}`)} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
            <LinearGradient colors={gradients.navy} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: 'rgba(201,162,39,0.6)', ...shadow }}>
              <Text style={{ color: colors.gold, fontWeight: '800', fontSize: 11, letterSpacing: 1.5 }}>
                {current.study_date >= today() ? 'THIS SUNDAY' : 'LATEST'} · {fmtDate(current.study_date).toUpperCase()}
              </Text>
              <Text style={{ color: colors.white, fontSize: 24, fontWeight: '800', marginTop: 6 }}>{current.topic}</Text>
              {current.memory_verse && (
                <Text style={{ color: colors.goldLight, fontStyle: 'italic', marginTop: spacing.sm, lineHeight: 21 }} numberOfLines={3}>"{current.memory_verse}"</Text>
              )}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.md }}>
                <Text style={{ color: colors.white, fontWeight: '800' }}>Open outline</Text>
                <Ionicons name="arrow-forward" size={18} color={colors.gold} style={{ marginLeft: 6 }} />
              </View>
            </LinearGradient>
          </Pressable>
          {past.length > 0 && <Label>Previous weeks</Label>}
        </>
      ) : null}
      ListEmptyComponent={loading || current ? null : <Empty text="No Sunday Scriptural Study outlines yet." />}
      renderItem={({ item }) => (
        <Card onPress={() => router.push(`/study/${item.id}`)} style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
          <DateBadge date={item.study_date} />
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }} numberOfLines={2}>{item.topic}</Text>
            {item.bible_reading && <Text style={{ color: colors.muted, marginTop: 2 }} numberOfLines={1}>📖 {item.bible_reading}</Text>}
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.gold} />
        </Card>
      )}
    />
  );
}
