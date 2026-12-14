import * as DocumentPicker from 'expo-document-picker';
import { useEffect, useState } from 'react';
import { Alert, Image, Switch, Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Body, Button, Card, Field, H2, Label, Screen } from '@/components/ui';
import { naira } from '@/lib/payments';
import { supabase } from '@/lib/supabase';
import { publicUrl, uploadToBucket } from '@/lib/upload';
import { colors, spacing } from '@/lib/theme';

type Book = {
  id: string; title: string; author: string | null; description: string | null; price_kobo: number;
  cover_url: string | null; file_path: string; is_published: boolean; sales?: number; revenue?: number;
};

export default function AdminEbooks() {
  const [books, setBooks] = useState<Book[]>([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('0');
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [cover, setCover] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [{ data: b }, { data: p }] = await Promise.all([
      supabase.from('ebooks').select('*').order('created_at', { ascending: false }),
      supabase.from('ebook_purchases').select('ebook_id, amount_kobo').eq('status', 'approved'),
    ]);
    const stats = new Map<string, { sales: number; revenue: number }>();
    (p ?? []).forEach((x) => {
      const s = stats.get(x.ebook_id) ?? { sales: 0, revenue: 0 };
      stats.set(x.ebook_id, { sales: s.sales + 1, revenue: s.revenue + x.amount_kobo });
    });
    setBooks((b ?? []).map((x) => ({ ...x, ...(stats.get(x.id) ?? { sales: 0, revenue: 0 }) })));
  };
  useEffect(() => { load(); }, []);

  const pickBook = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'application/epub+zip'], copyToCacheDirectory: true });
    if (!r.canceled) setFile(r.assets[0]);
  };
  const pickCover = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
    if (!r.canceled) setCover(r.assets[0]);
  };

  const save = async () => {
    const naira = Number(price.replace(/[^0-9.]/g, '') || '0');
    if (!title.trim()) return Alert.alert('Title is required');
    if (!file) return Alert.alert('Choose the ebook file (PDF or EPUB)');
    
    setBusy(true);
    try {
      const file_path = await uploadToBucket('ebooks', 'files', file, 'application/pdf');
      const cover_url = cover ? publicUrl('ebook-covers', await uploadToBucket('ebook-covers', 'covers', cover, 'image/jpeg')) : null;
      const { error } = await supabase.from('ebooks').insert({
        title: title.trim(), author: author.trim() || null, description: description.trim() || null,
        price_kobo: Math.round(naira * 100), file_path, cover_url,
      });
      if (error) throw error;
      Alert.alert('Published', `"${title.trim()}" is now in the store.`);
      setTitle(''); setAuthor(''); setDescription(''); setPrice('0'); setFile(null); setCover(null);
      load();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? String(e));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (b: Book) => { await supabase.from('ebooks').update({ is_published: !b.is_published }).eq('id', b.id); load(); };

  const remove = (b: Book) => Alert.alert('Delete ebook?', b.sales ? `${b.sales} people own it and will lose access.` : b.title, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete', style: 'destructive', onPress: async () => {
        await supabase.storage.from('ebooks').remove([b.file_path]);
        const marker = '/storage/v1/object/public/ebook-covers/';
        if (b.cover_url?.includes(marker)) await supabase.storage.from('ebook-covers').remove([b.cover_url.split(marker)[1]]);
        await supabase.from('ebooks').delete().eq('id', b.id);
        load();
      },
    },
  ]);

  return (
    <AdminOnly>
      <Screen>
        <Card>
          <H2>Add an ebook</H2>
          <Field label="Title" value={title} onChangeText={setTitle} />
          <Field label="Author" value={author} onChangeText={setAuthor} />
          <Field label="Description" value={description} onChangeText={setDescription} multiline />
          <Field label="Price in naira (0 = free)" value={price} onChangeText={setPrice} keyboardType="numeric" />
          <Button title={file ? `📄 ${file.name}` : 'Choose ebook file (PDF / EPUB)'} variant="outline" onPress={pickBook} />
          <Button title={cover ? `🖼 ${cover.name}` : 'Choose cover image (optional)'} variant="outline" onPress={pickCover} />
          {cover && <Image source={{ uri: cover.uri }} style={{ width: 90, aspectRatio: 2 / 3, borderRadius: 8, alignSelf: 'center', marginVertical: spacing.sm }} />}
          <Button title="Publish to store" onPress={save} loading={busy} />
        </Card>

        <Label>In the store</Label>
        {books.map((b) => (
          <Card key={b.id} style={{ flexDirection: 'row' }}>
            {b.cover_url
              ? <Image source={{ uri: b.cover_url }} style={{ width: 56, aspectRatio: 2 / 3, borderRadius: 6 }} />
              : <View style={{ width: 56, aspectRatio: 2 / 3, borderRadius: 6, backgroundColor: colors.navy }} />}
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <H2>{b.title}</H2>
              <Body muted>{b.price_kobo === 0 ? 'Free' : naira(b.price_kobo)} · {b.sales} {b.price_kobo === 0 ? 'downloads' : `sold · ${naira(b.revenue ?? 0)}`}</Body>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Switch value={b.is_published} onValueChange={() => toggle(b)} trackColor={{ true: colors.gold }} />
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{b.is_published ? 'Visible' : 'Hidden'}</Text>
                </View>
                <Text style={{ color: colors.danger, fontWeight: '700' }} onPress={() => remove(b)}>Delete</Text>
              </View>
            </View>
          </Card>
        ))}
      </Screen>
    </AdminOnly>
  );
}
