import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Button, Card, Field, Label, Screen } from '@/components/ui';
import { Announcement, supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

export default function AnnouncementEditor() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [when, setWhen] = useState('');
  const [location, setLocation] = useState('');
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Announcement[]>([]);

  const load = () => supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(30).then(({ data }) => setItems(data ?? []));
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!title.trim()) return Alert.alert('Title is required');
    let event_date: string | null = null;
    if (when.trim()) {
      const d = new Date(when.trim().replace(' ', 'T'));
      if (isNaN(d.getTime())) return Alert.alert('Event date must look like 2026-12-25 10:00');
      event_date = d.toISOString();
    }
    setBusy(true);
    const { error } = await supabase.from('announcements').insert({ title: title.trim(), body: body.trim() || null, event_date, location: location.trim() || null });
    setBusy(false);
    if (error) return Alert.alert('Error', error.message);
    setTitle(''); setBody(''); setWhen(''); setLocation('');
    load();
  };

  const remove = async (id: string) => { await supabase.from('announcements').delete().eq('id', id); load(); };

  return (
    <AdminOnly>
      <Screen>
        <Field label="Title" value={title} onChangeText={setTitle} />
        <Field label="Details" value={body} onChangeText={setBody} multiline />
        <Field label="Event date & time (optional)" placeholder="2026-12-25 10:00" value={when} onChangeText={setWhen} />
        <Field label="Location (optional)" value={location} onChangeText={setLocation} />
        <Button title="Post Announcement" onPress={save} loading={busy} />

        <Label>Posted</Label>
        {items.map((a) => (
          <Card key={a.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}><Text style={{ color: colors.navy, fontWeight: '700' }}>{a.title}</Text></View>
            <Text style={{ color: colors.danger, fontWeight: '600' }} onPress={() => remove(a.id)}>Delete</Text>
          </Card>
        ))}
      </Screen>
    </AdminOnly>
  );
}
