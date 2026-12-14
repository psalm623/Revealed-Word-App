import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Linking, Modal, Pressable, Text, TextInput, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Body, Button, Card, Chip, Empty, H2, Screen } from '@/components/ui';
import { naira } from '@/lib/payments';
import { fmtDate, supabase } from '@/lib/supabase';
import { colors, radius, spacing } from '@/lib/theme';

type Status = 'pending' | 'approved' | 'rejected';
type Row = {
  id: string; user_id: string; ebook_id: string; amount_kobo: number; proof_path: string | null;
  status: Status; admin_note: string | null; created_at: string;
  ebooks: { title: string } | null; name?: string; phone?: string | null; proofUrl?: string | null;
};

export default function BookPayments() {
  const [filter, setFilter] = useState<Status>('pending');
  const [rows, setRows] = useState<Row[]>([]);
  const [zoom, setZoom] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Row | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase.from('ebook_purchases')
      .select('id, user_id, ebook_id, amount_kobo, proof_path, status, admin_note, created_at, ebooks(title)')
      .eq('status', filter).gt('amount_kobo', 0).order('created_at', { ascending: filter === 'pending' }).limit(100);
    const list = (data ?? []) as unknown as Row[];
    const ids = [...new Set(list.map((r) => r.user_id))];
    const { data: profs } = ids.length ? await supabase.from('profiles').select('id, full_name, phone').in('id', ids) : { data: [] as any[] };
    const pm = new Map((profs ?? []).map((p: any) => [p.id, p]));
    // Signed links so admins can view the private proof files for an hour.
    const paths = list.map((r) => r.proof_path).filter(Boolean) as string[];
    const { data: signed } = paths.length ? await supabase.storage.from('payment-proofs').createSignedUrls(paths, 3600) : { data: [] };
    const um = new Map((signed ?? []).map((s: any) => [s.path, s.signedUrl]));
    setRows(list.map((r) => ({
      ...r, name: pm.get(r.user_id)?.full_name ?? 'Member', phone: pm.get(r.user_id)?.phone,
      proofUrl: r.proof_path ? um.get(r.proof_path) : null,
    })));
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const approve = (r: Row) => Alert.alert('Approve payment?', `Unlock "${r.ebooks?.title}" for ${r.name}. Only approve after the ${naira(r.amount_kobo)} is in the account.`, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Approve', onPress: async () => {
        const { error } = await supabase.from('ebook_purchases').update({ status: 'approved', admin_note: null }).eq('id', r.id);
        if (error) return Alert.alert('Error', error.message);
        load();
      },
    },
  ]);

  const reject = async () => {
    if (!rejecting) return;
    const { error } = await supabase.from('ebook_purchases')
      .update({ status: 'rejected', admin_note: reason.trim() || 'We could not confirm this transfer.' }).eq('id', rejecting.id);
    if (error) return Alert.alert('Error', error.message);
    setRejecting(null); setReason('');
    load();
  };

  const isPdf = (r: Row) => r.proof_path?.toLowerCase().endsWith('.pdf');

  return (
    <AdminOnly>
      <Screen>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          {(['pending', 'approved', 'rejected'] as Status[]).map((s) => <Chip key={s} label={s} active={filter === s} onPress={() => setFilter(s)} />)}
        </View>
        {filter === 'pending' && rows.length > 0 && <Body muted>Check each amount against your bank statement before approving.</Body>}
        {rows.length === 0 && <Empty text={`No ${filter} payments.`} />}
        {rows.map((r) => (
          <Card key={r.id} style={{ marginTop: spacing.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <H2>{r.ebooks?.title ?? 'Ebook'}</H2>
                <Text style={{ color: colors.navy, fontWeight: '600' }}>{r.name}{r.phone ? ` · ${r.phone}` : ''}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>Submitted {fmtDate(r.created_at)}</Text>
              </View>
              <Text style={{ color: colors.goldDark, fontWeight: '800', fontSize: 18 }}>{naira(r.amount_kobo)}</Text>
            </View>

            {r.proofUrl && (isPdf(r) ? (
              <Button title="📄 Open PDF receipt" variant="outline" onPress={() => Linking.openURL(r.proofUrl!)} />
            ) : (
              <Pressable onPress={() => setZoom(r.proofUrl!)}>
                <Image source={{ uri: r.proofUrl }} style={{ width: '100%', height: 220, borderRadius: radius.sm, marginTop: spacing.sm, backgroundColor: '#eee' }} resizeMode="contain" />
                <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 4 }}>Tap to enlarge</Text>
              </Pressable>
            ))}

            {r.status === 'rejected' && r.admin_note && <Text style={{ color: colors.danger, marginTop: spacing.sm }}>Reason: {r.admin_note}</Text>}
            {r.status === 'pending' && (
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                <View style={{ flex: 1 }}><Button title="Reject" variant="danger" onPress={() => setRejecting(r)} /></View>
                <View style={{ flex: 1 }}><Button title="Approve" onPress={() => approve(r)} /></View>
              </View>
            )}
          </Card>
        ))}
      </Screen>

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center' }} onPress={() => setZoom(null)}>
          {zoom && <Image source={{ uri: zoom }} style={{ width: '100%', height: '85%' }} resizeMode="contain" />}
        </Pressable>
      </Modal>

      <Modal visible={!!rejecting} transparent animationType="fade" onRequestClose={() => setRejecting(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: spacing.lg }}>
          <Card>
            <H2>Reject this payment?</H2>
            <Body muted>The member will see this reason and can upload a new proof.</Body>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. Amount not received yet"
              placeholderTextColor={colors.muted}
              style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm, padding: 12, marginVertical: spacing.md, color: colors.text }}
            />
            <Button title="Reject" variant="danger" onPress={reject} />
            <Button title="Cancel" variant="outline" onPress={() => { setRejecting(null); setReason(''); }} />
          </Card>
        </View>
      </Modal>
    </AdminOnly>
  );
}
