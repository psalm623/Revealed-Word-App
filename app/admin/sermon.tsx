import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Body, Button, Card, Field, Label, Screen } from '@/components/ui';
import { fmtDate, Sermon, supabase, today } from '@/lib/supabase';
import { colors, radius, spacing } from '@/lib/theme';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export default function SermonUpload() {
  const [title, setTitle] = useState('');
  const [preacher, setPreacher] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today());
  const [type, setType] = useState<'audio' | 'video'>('audio');
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<Sermon[]>([]);

  const load = () => supabase.from('sermons').select('*').order('created_at', { ascending: false }).limit(20).then(({ data }) => setRecent(data ?? []));
  useEffect(() => { load(); }, []);

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: type === 'audio' ? 'audio/*' : 'video/*', copyToCacheDirectory: true });
    if (!res.canceled) setFile(res.assets[0]);
  };

  // Streams the file straight from disk to Supabase Storage, so large videos don't have to fit in memory.
  const uploadFile = async (asset: DocumentPicker.DocumentPickerAsset) => {
    const { data: { session } } = await supabase.auth.getSession();
    const ext = asset.name.split('.').pop() ?? (type === 'audio' ? 'mp3' : 'mp4');
    const path = `${type}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const res = await FileSystem.uploadAsync(`${SUPABASE_URL}/storage/v1/object/sermons/${path}`, asset.uri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: {
        Authorization: `Bearer ${session?.access_token}`,
        apikey: ANON,
        'Content-Type': asset.mimeType ?? (type === 'audio' ? 'audio/mpeg' : 'video/mp4'),
        'x-upsert': 'false',
      },
    });
    if (res.status >= 300) throw new Error(`Upload failed (${res.status}): ${res.body}`);
    return supabase.storage.from('sermons').getPublicUrl(path).data.publicUrl;
  };

  const save = async () => {
    if (!title.trim()) return Alert.alert('Title is required');
    if (!file && !link.trim()) return Alert.alert('Choose a file or paste a direct media link');
    setBusy(true);
    try {
      const media_url = file ? await uploadFile(file) : link.trim();
      const { error } = await supabase.from('sermons').insert({
        title: title.trim(), preacher: preacher.trim() || null, description: description.trim() || null,
        media_type: type, media_url, preached_on: date,
      });
      if (error) throw error;
      Alert.alert('Uploaded', 'Sermon is now available to members.');
      setTitle(''); setPreacher(''); setDescription(''); setFile(null); setLink('');
      load();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? String(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = (s: Sermon) =>
    Alert.alert('Delete sermon?', s.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          const marker = '/storage/v1/object/public/sermons/';
          if (s.media_url.includes(marker)) await supabase.storage.from('sermons').remove([s.media_url.split(marker)[1]]);
          await supabase.from('sermons').delete().eq('id', s.id);
          load();
        },
      },
    ]);

  return (
    <AdminOnly>
      <Screen>
        <Label>Media type</Label>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          {(['audio', 'video'] as const).map((t) => (
            <Pressable key={t} onPress={() => { setType(t); setFile(null); }}
              style={{ flex: 1, padding: 12, borderRadius: radius.sm, alignItems: 'center', backgroundColor: type === t ? colors.navy : colors.white, borderWidth: 1, borderColor: colors.gold }}>
              <Text style={{ color: type === t ? colors.goldLight : colors.navy, fontWeight: '700', textTransform: 'capitalize' }}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <Field label="Title" value={title} onChangeText={setTitle} />
        <Field label="Preacher" value={preacher} onChangeText={setPreacher} />
        <Field label="Date preached (YYYY-MM-DD)" value={date} onChangeText={setDate} />
        <Field label="Description" value={description} onChangeText={setDescription} multiline />

        <Card>
          <Button title={file ? `Selected: ${file.name}` : `Choose ${type} file`} variant="outline" onPress={pick} />
          {file?.size ? <Body muted>{(file.size / 1024 / 1024).toFixed(1)} MB</Body> : null}
          <Text style={{ textAlign: 'center', color: colors.muted, marginVertical: spacing.sm }}>— or —</Text>
          <Field label="Direct media link (.mp3 / .mp4)" value={link} onChangeText={setLink} autoCapitalize="none" placeholder="https://…" />
        </Card>

        <Button title="Upload Sermon" onPress={save} loading={busy} />
        {busy && <Body muted>Uploading… large videos can take a few minutes. Keep the app open.</Body>}

        <Label>Recent uploads</Label>
        {recent.map((s) => (
          <Card key={s.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.navy, fontWeight: '700' }}>{s.title}</Text>
              <Text style={{ color: colors.muted }}>{s.media_type} · {fmtDate(s.preached_on)}</Text>
            </View>
            <Text style={{ color: colors.danger, fontWeight: '600' }} onPress={() => remove(s)}>Delete</Text>
          </Card>
        ))}
      </Screen>
    </AdminOnly>
  );
}
