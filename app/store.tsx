import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import BankAccountCard from '@/components/BankAccountCard';
import { Body, Button, Card, Chip, Empty, Label } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { markSeen } from '@/lib/newBadges';
import { BankAccount, loadAccounts, naira } from '@/lib/payments';
import { supabase } from '@/lib/supabase';
import { uploadToBucket } from '@/lib/upload';
import { colors, gradients, radius, shadow, spacing } from '@/lib/theme';

export type Ebook = {
  id: string; title: string; author: string | null; description: string | null;
  price_kobo: number; cover_url: string | null; file_path: string;
};
type Request = { ebook_id: string; status: 'pending' | 'approved' | 'rejected'; admin_note: string | null; created_at: string };

// Apple requires In-App Purchase for digital goods, so on iPhone/iPad paid books are not offered:
// only free books and books the member already owns (or is awaiting) are shown.
// Store policies (Apple 3.1.1, Google Play Payments) require in-app billing for ebooks.
// Hidden on all platforms until IAP / Play Billing lands in v1.1.
const PAID_BOOKS_ALLOWED = false;

export default function Store() {
  const { session } = useAuth();
  const [books, setBooks] = useState<Ebook[]>([]);
  const [requests, setRequests] = useState<Map<string, Request>>(new Map());
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  const [open, setOpen] = useState<Ebook | null>(null);
  const [proof, setProof] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: b }, { data: p }, accts] = await Promise.all([
      supabase.from('ebooks').select('*').eq('is_published', true).order('created_at', { ascending: false }),
      supabase.from('ebook_purchases').select('ebook_id, status, admin_note, created_at').order('created_at', { ascending: true }),
      loadAccounts('books').catch(() => [] as BankAccount[]),
    ]);
    setBooks(b ?? []);
    // Latest request per book wins.
    setRequests(new Map((p ?? []).map((r) => [r.ebook_id, r as Request])));
    setAccounts(accts);
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => { load(); markSeen('ebooks'); }, [load]));

  const statusOf = (id: string) => requests.get(id)?.status;

  const read = async (b: Ebook) => {
    const { data, error } = await supabase.storage.from('ebooks').createSignedUrl(b.file_path, 60 * 60);
    if (error || !data) return Alert.alert('Could not open', error?.message ?? 'Try again');
    Linking.openURL(data.signedUrl);
  };

  const pickProof = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'], copyToCacheDirectory: true });
    if (!r.canceled) setProof(r.assets[0]);
  };

  const submit = async (b: Ebook) => {
    setBusy(true);
    try {
      let proofPath: string | null = null;
      if (b.price_kobo > 0) {
        if (!proof) throw new Error('Please attach a screenshot or receipt of your transfer.');
        proofPath = await uploadToBucket('payment-proofs', session!.user.id, proof, 'image/jpeg');
      }
      const { data, error } = await supabase.rpc('submit_ebook_payment', { p_ebook: b.id, p_proof_path: proofPath });
      if (error) throw error;
      setProof(null);
      await load();
      if (data === 'approved') {
        Alert.alert("It's yours! 📚", `"${b.title}" is now in your library.`, [{ text: 'Later' }, { text: 'Read now', onPress: () => read(b) }]);
      } else {
        Alert.alert('Proof received 🙏', 'An admin will confirm your transfer. Your book unlocks as soon as it is approved.');
      }
    } catch (e: any) {
      Alert.alert('Could not submit', e.message);
    } finally {
      setBusy(false);
    }
  };

  const owned = books.filter((b) => statusOf(b.id) === 'approved').length;
  const mine = (b: Ebook) => statusOf(b.id) === 'approved' || statusOf(b.id) === 'pending';
  const available = PAID_BOOKS_ALLOWED ? books : books.filter((b) => b.price_kobo === 0 || mine(b));
  const shown = tab === 'mine' ? available.filter(mine) : available;
  const priceText = (b: Ebook) => (b.price_kobo === 0 ? 'FREE' : PAID_BOOKS_ALLOWED ? naira(b.price_kobo) : '');

  const badge = (b: Ebook) => {
    const st = statusOf(b.id);
    if (st === 'approved') return { text: '✓ Owned', color: colors.success };
    if (st === 'pending') return { text: '⏳ Awaiting approval', color: colors.goldDark };
    return { text: priceText(b), color: colors.goldDark };
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <FlatList
        data={shown}
        keyExtractor={(b) => b.id}
        numColumns={2}
        refreshing={loading}
        onRefresh={load}
        columnWrapperStyle={{ gap: spacing.md }}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 60 }}
        ListHeaderComponent={
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
            <Chip label="All books" active={tab === 'all'} onPress={() => setTab('all')} />
            <Chip label={`My library (${owned})`} active={tab === 'mine'} onPress={() => setTab('mine')} />
          </View>
        }
        ListEmptyComponent={loading ? null : <Empty text={tab === 'mine' ? 'Books you get will appear here.' : 'No books yet. Check back soon.'} />}
        renderItem={({ item }) => (
          <Pressable onPress={() => { setProof(null); setOpen(item); }} style={({ pressed }) => [styles.tile, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
            <Cover book={item} />
            <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
            {item.author && <Text style={styles.author} numberOfLines={1}>{item.author}</Text>}
            <Text style={[styles.price, { color: badge(item).color }]}>{badge(item).text}</Text>
          </Pressable>
        )}
      />

      <Modal visible={!!open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(null)}>
        {open && (
          <ScrollView style={{ flex: 1, backgroundColor: colors.cream }} contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
            <Pressable onPress={() => setOpen(null)} style={{ alignSelf: 'flex-end', padding: 6 }}>
              <Ionicons name="close-circle" size={32} color={colors.muted} />
            </Pressable>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 170 }}><Cover book={open} /></View>
              <Text style={[styles.title, { fontSize: 22, textAlign: 'center', marginTop: spacing.md }]}>{open.title}</Text>
              {open.author && <Text style={[styles.author, { fontSize: 15 }]}>by {open.author}</Text>}
              <Text style={[styles.price, { fontSize: 22, marginTop: spacing.sm }]}>{priceText(open)}</Text>
            </View>
            {open.description && <View style={{ marginTop: spacing.md }}><Body>{open.description}</Body></View>}

            <View style={{ marginTop: spacing.lg }}>
              {statusOf(open.id) === 'approved' ? (
                <Button title="📖  Read now" onPress={() => read(open)} />
              ) : statusOf(open.id) === 'pending' ? (
                <Card style={{ borderColor: colors.gold }}>
                  <Text style={{ color: colors.goldDark, fontWeight: '800', fontSize: 16 }}>⏳ Awaiting confirmation</Text>
                  <Body muted>We've received your proof of transfer. The book unlocks as soon as an admin confirms it.</Body>
                </Card>
              ) : open.price_kobo === 0 ? (
                <Button title="Get it free" onPress={() => submit(open)} loading={busy} />
              ) : !PAID_BOOKS_ALLOWED ? null : (
                <>
                  {statusOf(open.id) === 'rejected' && (
                    <Card style={{ borderColor: colors.danger }}>
                      <Text style={{ color: colors.danger, fontWeight: '800' }}>Your last proof wasn't accepted</Text>
                      <Body muted>{requests.get(open.id)?.admin_note ?? 'Please check the amount and try again.'}</Body>
                    </Card>
                  )}
                  <Label>1. Transfer {naira(open.price_kobo)} to</Label>
                  {accounts.length === 0 && <Body muted>Payment details will be posted soon.</Body>}
                  {accounts.map((a) => <BankAccountCard key={a.id} account={a} />)}
                  <Body muted>Use your name and "{open.title}" as the narration.</Body>

                  <Label>2. Upload proof of transfer</Label>
                  <Button title={proof ? `📎 ${proof.name}` : 'Attach screenshot or receipt'} variant="outline" onPress={pickProof} />
                  {proof?.mimeType?.startsWith('image/') && (
                    <Image source={{ uri: proof.uri }} style={{ width: '60%', aspectRatio: 0.6, alignSelf: 'center', borderRadius: radius.sm, marginVertical: spacing.sm }} resizeMode="contain" />
                  )}
                  <Button title="Submit for confirmation" onPress={() => submit(open)} loading={busy} disabled={!proof} />
                </>
              )}
            </View>
          </ScrollView>
        )}
      </Modal>
    </View>
  );
}

function Cover({ book }: { book: Ebook }) {
  if (book.cover_url) return <Image source={{ uri: book.cover_url }} style={styles.cover} resizeMode="cover" />;
  return (
    <LinearGradient colors={gradients.navy} style={[styles.cover, { justifyContent: 'center', alignItems: 'center', padding: 10 }]}>
      <Ionicons name="book" size={34} color={colors.gold} />
      <Text style={{ color: colors.goldLight, fontWeight: '800', textAlign: 'center', marginTop: 8 }} numberOfLines={3}>{book.title}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, marginBottom: spacing.lg, maxWidth: '48%' },
  cover: { width: '100%', aspectRatio: 2 / 3, borderRadius: radius.sm, backgroundColor: colors.navy, ...shadow },
  title: { color: colors.navy, fontWeight: '800', fontSize: 15, marginTop: 8 },
  author: { color: colors.muted, fontSize: 13, marginTop: 2 },
  price: { color: colors.goldDark, fontWeight: '800', marginTop: 4 },
});
