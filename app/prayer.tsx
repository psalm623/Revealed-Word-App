import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { Body, Button, Card, Field, Label, Screen } from '@/components/ui';
import { fmtDate, supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

type PR = { id: string; request: string; status: string; created_at: string; is_anonymous: boolean };
const statusColor: { [k: string]: string } = { open: colors.goldDark, prayed: colors.navyLight, answered: colors.success };

export default function Prayer() {
  const [text, setText] = useState('');
  const [anon, setAnon] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<PR[]>([]);

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    const { data } = await supabase.from('prayer_requests').select('*').eq('user_id', u.user?.id).order('created_at', { ascending: false });
    setMine(data ?? []);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const submit = async () => {
    if (!text.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('prayer_requests').insert({ request: text.trim(), is_anonymous: anon });
    setBusy(false);
    if (error) return Alert.alert('Error', error.message);
    setText('');
    Alert.alert('Received 🙏', 'Our prayer team will stand with you in prayer.');
    load();
  };

  return (
    <Screen>
      <Card>
        <Body muted>Share your prayer need with the pastoral team. Requests are private to you and church leadership.</Body>
        <View style={{ height: spacing.md }} />
        <Field label="Prayer request" value={text} onChangeText={setText} multiline />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
          <Text style={{ color: colors.navy }}>Hide my name from the prayer team</Text>
          <Switch value={anon} onValueChange={setAnon} trackColor={{ true: colors.gold }} />
        </View>
        <Button title="Submit Request" onPress={submit} loading={busy} />
      </Card>

      {mine.length > 0 && <Label>My requests</Label>}
      {mine.map((p) => (
        <Card key={p.id}>
          <Body>{p.request}</Body>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm }}>
            <Text style={{ color: colors.muted }}>{fmtDate(p.created_at)}</Text>
            <Text style={{ color: statusColor[p.status], fontWeight: '700', textTransform: 'capitalize' }}>{p.status}</Text>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
