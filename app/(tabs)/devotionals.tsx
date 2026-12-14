import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Card, DateBadge, Empty, FeatureCard } from '@/components/ui';
import { Devotional, supabase, today } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

export default function Devotionals() {
  const router = useRouter();
  const [items, setItems] = useState<Devotional[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data }, { data: reads }] = await Promise.all([
      // Only today and earlier: admins can schedule future devotionals in advance.
      supabase.from('devotionals').select('*').lte('date', today()).order('date', { ascending: false }).limit(60),
      supabase.from('devotional_reads').select('devotional_id'),
    ]);
    setItems(data ?? []);
    setReadIds(new Set((reads ?? []).map((r) => r.devotional_id)));
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <FlatList
      style={{ backgroundColor: colors.cream }}
      contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}
      data={items}
      keyExtractor={(i) => i.id}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={
        <FeatureCard style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="flame" size={30} color={colors.gold} />
          <View style={{ marginLeft: spacing.md }}>
            <Text style={{ color: colors.white, fontSize: 24, fontWeight: '800' }}>{readIds.size}</Text>
            <Text style={{ color: '#C9D3E3' }}>devotional{readIds.size === 1 ? '' : 's'} read. Keep growing in the Word!</Text>
          </View>
        </FeatureCard>
      }
      ListEmptyComponent={loading ? null : <Empty text="No devotionals yet." />}
      renderItem={({ item, index }) => (
        <Card onPress={() => router.push(`/devotional/${item.id}`)} style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
          <DateBadge date={item.date} highlight={index === 0 && item.date === today()} />
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            {index === 0 && item.date === today() && <Text style={{ color: colors.goldDark, fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>TODAY</Text>}
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }} numberOfLines={2}>{item.title}</Text>
            {item.scripture_ref && <Text style={{ color: colors.muted, marginTop: 2 }}>{item.scripture_ref}</Text>}
          </View>
          {readIds.has(item.id)
            ? <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            : <Ionicons name="chevron-forward" size={20} color={colors.gold} />}
        </Card>
      )}
    />
  );
}
