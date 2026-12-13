import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Body, Card, Empty, H2, Chip } from '@/components/ui';
import { fmtDate, Sermon, supabase } from '@/lib/supabase';
import { colors, radius, spacing } from '@/lib/theme';

const FILTERS = ['all', 'video', 'audio'] as const;

export default function Sermons() {
  const router = useRouter();
  const [items, setItems] = useState<Sermon[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('sermons').select('*').order('preached_on', { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const shown = items.filter(
    (s) => (filter === 'all' || s.media_type === filter) &&
      (!q || `${s.title} ${s.preacher ?? ''}`.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.cream }}
      contentContainerStyle={{ padding: spacing.md }}
      data={shown}
      keyExtractor={(i) => i.id}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={
        <View style={{ marginBottom: spacing.md }}>
          <TextInput
            placeholder="Search sermons or preacher…"
            placeholderTextColor={colors.muted}
            value={q}
            onChangeText={setQ}
            style={{ backgroundColor: colors.white, borderRadius: radius.sm, padding: 12, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm }}
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {FILTERS.map((f) => (
              <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={loading ? null : <Empty text="No sermons found." />}
      renderItem={({ item }) => (
        <Card onPress={() => router.push(`/sermon/${item.id}`)} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={item.media_type === 'video' ? 'videocam' : 'headset'} size={24} color={colors.gold} />
          </View>
          <View style={{ marginLeft: spacing.md, flex: 1 }}>
            <H2>{item.title}</H2>
            <Body muted>{[item.preacher, fmtDate(item.preached_on)].filter(Boolean).join(' · ')}</Body>
          </View>
        </Card>
      )}
    />
  );
}
