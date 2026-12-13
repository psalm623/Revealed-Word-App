import { useEffect, useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Body, Button, Card, Divider, Field, Label, Screen } from '@/components/ui';
import { Devotional, fmtDate, supabase, today } from '@/lib/supabase';
import { colors } from '@/lib/theme';

const blank = { date: today(), title: '', scripture_ref: '', scripture_text: '', body: '', prayer: '', confession: '' };

export default function DevotionalEditor() {
  const [form, setForm] = useState<typeof blank & { id?: string }>(blank);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<Devotional[]>([]);
  const set = (k: keyof typeof blank) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const load = () => supabase.from('devotionals').select('*').order('date', { ascending: false }).limit(30).then(({ data }) => setRecent(data ?? []));
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return Alert.alert('Date must be YYYY-MM-DD');
    if (!form.title.trim() || !form.body.trim()) return Alert.alert('Title and message are required');
    setBusy(true);
    const { id, ...rest } = form;
    const payload = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, v?.trim() || null]));
    const { error } = id
      ? await supabase.from('devotionals').update(payload).eq('id', id)
      : await supabase.from('devotionals').upsert(payload, { onConflict: 'date' });
    setBusy(false);
    if (error) return Alert.alert('Error', error.message);
    Alert.alert('Saved', `Devotional for ${fmtDate(form.date)} is published.`);
    setForm(blank);
    load();
  };

  const remove = async () => {
    if (!form.id) return;
    Alert.alert('Delete devotional?', form.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await supabase.from('devotionals').delete().eq('id', form.id!); setForm(blank); load(); } },
    ]);
  };

  return (
    <AdminOnly>
      <Screen>
        <Body muted>Tip: set a future date to schedule a devotional — members only see it on that day.</Body>
        <Divider />
        <Field label="Date (YYYY-MM-DD)" value={form.date} onChangeText={set('date')} />
        <Field label="Title" value={form.title} onChangeText={set('title')} />
        <Field label="Scripture reference" placeholder="e.g. John 1:1-5" value={form.scripture_ref} onChangeText={set('scripture_ref')} />
        <Field label="Scripture text" value={form.scripture_text} onChangeText={set('scripture_text')} multiline />
        <Field label="Message" value={form.body} onChangeText={set('body')} multiline style={{ minHeight: 220 }} />
        <Field label="Prayer" value={form.prayer} onChangeText={set('prayer')} multiline />
        <Field label="Confession / Declaration" value={form.confession} onChangeText={set('confession')} multiline />
        <Button title={form.id ? 'Update Devotional' : 'Publish Devotional'} onPress={save} loading={busy} />
        {form.id && <Button title="Cancel editing" variant="outline" onPress={() => setForm(blank)} />}
        {form.id && <Button title="Delete" variant="danger" onPress={remove} />}

        <Label>Recent & scheduled (tap to edit)</Label>
        {recent.map((d) => (
          <Pressable key={d.id} onPress={() => setForm({
            id: d.id, date: d.date, title: d.title, scripture_ref: d.scripture_ref ?? '', scripture_text: d.scripture_text ?? '',
            body: d.body, prayer: d.prayer ?? '', confession: d.confession ?? '',
          })}>
            <Card>
              <Text style={{ color: d.date > today() ? colors.success : colors.goldDark, fontWeight: '700' }}>
                {fmtDate(d.date)}{d.date > today() ? ' · scheduled' : ''}
              </Text>
              <Text style={{ color: colors.navy, fontWeight: '600' }}>{d.title}</Text>
            </Card>
          </Pressable>
        ))}
      </Screen>
    </AdminOnly>
  );
}
