import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Body, Card, Empty, Screen, Chip } from '@/components/ui';
import { fmtDate, supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

type PR = { id: string; request: string; status: string; created_at: string; is_anonymous: boolean; user_id: string; name?: string };
const STATUSES = ['open', 'prayed', 'answered'] as const;

export default function AdminPrayers() {
  const [items, setItems] = useState<PR[]>([]);
  const [filter, setFilter] = useState<string>('open');

  const load = async () => {
    const { data } = await supabase.from('prayer_requests').select('*').eq('status', filter).order('created_at', { ascending: false });
    const ids = [...new Set((data ?? []).filter((p) => !p.is_anonymous).map((p) => p.user_id))];
    const { data: profs } = ids.length ? await supabase.from('profiles').select('id, full_name').in('id', ids) : { data: [] as any[] };
    const names = new Map((profs ?? []).map((p: any) => [p.id, p.full_name]));
    setItems((data ?? []).map((p) => ({ ...p, name: p.is_anonymous ? 'Anonymous' : names.get(p.user_id) ?? 'Member' })));
  };
  useEffect(() => { load(); }, [filter]);

  const setStatus = async (id: string, status: string) => { await supabase.from('prayer_requests').update({ status }).eq('id', id); load(); };

  return (
    <AdminOnly>
      <Screen>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          {STATUSES.map((s) => (
            <Chip key={s} label={s} active={filter === s} onPress={() => setFilter(s)} />
          ))}
        </View>
        {items.length === 0 && <Empty text={`No ${filter} requests.`} />}
        {items.map((p) => (
          <Card key={p.id}>
            <Text style={{ color: colors.goldDark, fontWeight: '700' }}>{p.name} · {fmtDate(p.created_at)}</Text>
            <Body>{p.request}</Body>
            <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm }}>
              {STATUSES.filter((s) => s !== p.status).map((s) => (
                <Text key={s} onPress={() => setStatus(p.id, s)} style={{ color: colors.navy, fontWeight: '700', textTransform: 'capitalize' }}>Mark {s}</Text>
              ))}
            </View>
          </Card>
        ))}
      </Screen>
    </AdminOnly>
  );
}
