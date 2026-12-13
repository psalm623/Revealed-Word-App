import { useEffect, useState } from 'react';
import { Alert, Pressable, Share, Switch, Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Body, Button, Card, Field, H2, Label, Screen } from '@/components/ui';
import { fmtDate, Service, supabase, today } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

type Attendee = { checked_in_at: string; profiles: { full_name: string | null; phone: string | null } | null };

export default function Services() {
  const [name, setName] = useState('Sunday Service');
  const [date, setDate] = useState(today());
  const [code, setCode] = useState('');
  const [list, setList] = useState<(Service & { count: number })[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await supabase.from('services').select('*, attendance(count)').order('service_date', { ascending: false }).limit(30);
    setList((data ?? []).map((s: any) => ({ ...s, count: s.attendance?.[0]?.count ?? 0 })));
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    setBusy(true);
    const { data, error } = await supabase.from('services').insert({ name: name.trim(), service_date: date, is_open: true }).select().single();
    if (!error && code.trim()) await supabase.from('service_codes').insert({ service_id: data.id, code: code.trim().toUpperCase() });
    setBusy(false);
    if (error) return Alert.alert('Error', error.message);
    Alert.alert('Check-in open', code ? `Announce the code "${code.toUpperCase()}" in church.` : 'Members can now mark attendance.');
    setCode('');
    load();
  };

  const toggle = async (s: Service) => { await supabase.from('services').update({ is_open: !s.is_open }).eq('id', s.id); load(); };

  const view = async (id: string) => {
    if (selected === id) return setSelected(null);
    setSelected(id);
    // attendance.user_id -> auth.users; join profiles via matching id
    const { data } = await supabase.from('attendance').select('checked_in_at, user_id').eq('service_id', id).order('checked_in_at');
    const ids = (data ?? []).map((a) => a.user_id);
    const { data: profs } = ids.length ? await supabase.from('profiles').select('id, full_name, phone').in('id', ids) : { data: [] as any[] };
    const map = new Map((profs ?? []).map((p: any) => [p.id, p]));
    setAttendees((data ?? []).map((a) => ({ checked_in_at: a.checked_in_at, profiles: map.get(a.user_id) ?? null })));
  };

  const exportList = (s: Service) =>
    Share.share({
      message: `${s.name} — ${fmtDate(s.service_date)}\nTotal: ${attendees.length}\n\n` +
        attendees.map((a, i) => `${i + 1}. ${a.profiles?.full_name ?? 'Unknown'}${a.profiles?.phone ? ' (' + a.profiles.phone + ')' : ''}`).join('\n'),
    });

  return (
    <AdminOnly>
      <Screen>
        <Card>
          <H2>Open check-in for a service</H2>
          <Field label="Service name" value={name} onChangeText={setName} />
          <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
          <Field label="Check-in code (optional, prevents remote check-ins)" value={code} onChangeText={setCode} autoCapitalize="characters" />
          <Button title="Open Check-in" onPress={create} loading={busy} />
        </Card>

        <Label>Services</Label>
        {list.map((s) => (
          <Card key={s.id}>
            <Pressable onPress={() => view(s.id)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <H2>{s.name}</H2>
                  <Body muted>{fmtDate(s.service_date)} · {s.count} present</Body>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Switch value={s.is_open} onValueChange={() => toggle(s)} trackColor={{ true: colors.gold }} />
                  <Text style={{ fontSize: 11, color: colors.muted }}>{s.is_open ? 'Open' : 'Closed'}</Text>
                </View>
              </View>
            </Pressable>
            {selected === s.id && (
              <View style={{ marginTop: spacing.sm }}>
                {attendees.length === 0 && <Body muted>No one has checked in yet.</Body>}
                {attendees.map((a, i) => (
                  <Text key={i} style={{ paddingVertical: 4, color: colors.text }}>
                    {i + 1}. {a.profiles?.full_name ?? 'Unknown'} <Text style={{ color: colors.muted }}>{new Date(a.checked_in_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                  </Text>
                ))}
                {attendees.length > 0 && <Button title="Share / Export list" variant="outline" onPress={() => exportList(s)} />}
              </View>
            )}
          </Card>
        ))}
      </Screen>
    </AdminOnly>
  );
}
