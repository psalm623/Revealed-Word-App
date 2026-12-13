import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Text } from 'react-native';
import { Body, Card, Empty, H2 } from '@/components/ui';
import { fmtDate, StudyOutline, supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

export default function Study() {
  const router = useRouter();
  const [items, setItems] = useState<StudyOutline[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('study_outlines').select('*').order('study_date', { ascending: false }).limit(52);
    setItems(data ?? []);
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
      ListEmptyComponent={loading ? null : <Empty text="No study outlines yet." />}
      renderItem={({ item, index }) => (
        <Card onPress={() => router.push(`/study/${item.id}`)} style={index === 0 ? { borderColor: colors.gold, borderWidth: 2 } : undefined}>
          <Text style={{ color: colors.goldDark, fontWeight: '700' }}>{index === 0 ? 'THIS WEEK · ' : ''}{fmtDate(item.study_date)}</Text>
          <H2>{item.topic}</H2>
          {item.memory_verse && <Body muted>Memory verse: {item.memory_verse}</Body>}
        </Card>
      )}
    />
  );
}
