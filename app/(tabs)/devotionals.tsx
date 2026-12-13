import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Body, Card, Empty, H2 } from '@/components/ui';
import { Devotional, fmtDate, supabase, today } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

export default function Devotionals() {
  const router = useRouter();
  const [items, setItems] = useState<Devotional[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data }, { data: reads }] = await Promise.all([
      // Only show today and earlier — admins can schedule future devotionals in advance.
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
      contentContainerStyle={{ padding: spacing.md }}
      data={items}
      keyExtractor={(i) => i.id}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={<Body muted>{readIds.size} devotional{readIds.size === 1 ? '' : 's'} read</Body>}
      ListEmptyComponent={loading ? null : <Empty text="No devotionals yet." />}
      renderItem={({ item }) => (
        <Card onPress={() => router.push(`/devotional/${item.id}`)} style={{ marginTop: spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.goldDark, fontWeight: '700' }}>{fmtDate(item.date)}</Text>
            {readIds.has(item.id) && <Text style={{ color: colors.success, fontWeight: '700' }}>✓ Read</Text>}
          </View>
          <H2>{item.title}</H2>
          {item.scripture_ref && <Body muted>{item.scripture_ref}</Body>}
        </Card>
      )}
    />
  );
}
