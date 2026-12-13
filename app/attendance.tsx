import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Body, Button, Card, Empty, Field, H2, Label, Screen, FeatureCard } from '@/components/ui';
import { fmtDate, Service, supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

type Record = { service_id: string; checked_in_at: string; services: { name: string; service_date: string } | null };

export default function Attendance() {
  const [open, setOpen] = useState<(Service & { needsCode: boolean })[]>([]);
  const [history, setHistory] = useState<Record[]>([]);
  const [codes, setCodes] = useState<{ [id: string]: string }>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [{ data: svc }, { data: hist }] = await Promise.all([
      supabase.from('services').select('*').eq('is_open', true).order('service_date', { ascending: false }),
      supabase.from('attendance').select('service_id, checked_in_at, services(name, service_date)').order('checked_in_at', { ascending: false }).limit(100),
    ]);
    const withCode = await Promise.all(
      (svc ?? []).map(async (s) => {
        const { data } = await supabase.rpc('service_has_code', { p_service: s.id });
        return { ...s, needsCode: !!data };
      }),
    );
    setOpen(withCode);
    setHistory((hist as unknown as Record[]) ?? []);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const checkIn = async (s: Service & { needsCode: boolean }) => {
    setBusy(s.id);
    const { error } = await supabase.rpc('check_in', { p_service: s.id, p_code: codes[s.id] ?? null });
    setBusy(null);
    if (error) return Alert.alert('Could not check in', error.message);
    Alert.alert('Welcome! 🙏', `You're marked present for ${s.name}. God bless you.`);
    load();
  };

  const attended = new Set(history.map((h) => h.service_id));
  const thisMonth = history.filter((h) => new Date(h.checked_in_at).getMonth() === new Date().getMonth()
    && new Date(h.checked_in_at).getFullYear() === new Date().getFullYear()).length;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Stat n={thisMonth} label="This month" />
        <Stat n={history.length} label="All time" />
      </View>

      <Label>Open for check-in</Label>
      {open.length === 0 && <Card><Body muted>No service is open for check-in right now.</Body></Card>}
      {open.map((s) => (
        <Card key={s.id}>
          <H2>{s.name}</H2>
          <Body muted>{fmtDate(s.service_date)}</Body>
          {attended.has(s.id) ? (
            <Text style={{ color: colors.success, fontWeight: '700', marginTop: spacing.sm }}>✓ You're checked in</Text>
          ) : (
            <View style={{ marginTop: spacing.sm }}>
              {s.needsCode && (
                <Field label="Check-in code (announced in church)" value={codes[s.id] ?? ''} autoCapitalize="characters"
                  onChangeText={(t) => setCodes((c) => ({ ...c, [s.id]: t }))} />
              )}
              <Button title="I'm in church today" onPress={() => checkIn(s)} loading={busy === s.id} />
            </View>
          )}
        </Card>
      ))}

      <Label>My attendance history</Label>
      {history.length === 0 && <Empty text="No attendance recorded yet." />}
      {history.map((h) => (
        <View key={h.service_id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border }}>
          <Text style={{ color: colors.navy, fontWeight: '600' }}>{h.services?.name}</Text>
          <Text style={{ color: colors.muted }}>{h.services ? fmtDate(h.services.service_date) : ''}</Text>
        </View>
      ))}
    </Screen>
  );
}

const Stat = ({ n, label }: { n: number; label: string }) => (
  <FeatureCard style={{ flex: 1, alignItems: 'center' }}>
    <Text style={{ color: colors.gold, fontSize: 32, fontWeight: '800' }}>{n}</Text>
    <Text style={{ color: colors.white }}>{label}</Text>
  </FeatureCard>
);
