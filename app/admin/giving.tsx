import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Body, Button, Card, Chip, Field, H2, Label, Screen } from '@/components/ui';
import { BankAccount } from '@/lib/payments';
import { supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

type Kind = 'giving' | 'books';
const blank = { kind: 'giving' as Kind, purpose: '', bank_name: '', account_name: '', account_number: '', note: '' };

export default function AdminAccounts() {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [form, setForm] = useState<typeof blank & { id?: string }>(blank);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof blank) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const load = () => supabase.from('giving_accounts').select('*').order('kind').order('sort').then(({ data, error }) => {
    if (error) Alert.alert('Could not load accounts', error.message);
    setAccounts(data ?? []);
  });
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.purpose.trim() || !form.bank_name.trim() || !form.account_name.trim() || !/^\d{10}$/.test(form.account_number.trim())) {
      return Alert.alert('Check the details', 'Purpose, bank, account name and a 10-digit account number are required.');
    }
    setBusy(true);
    const { id, ...rest } = form;
    const payload = { ...rest, purpose: rest.purpose.trim(), note: rest.note.trim() || null, account_number: rest.account_number.trim() };
    const { error } = id
      ? await supabase.from('giving_accounts').update(payload).eq('id', id)
      : await supabase.from('giving_accounts').insert({ ...payload, sort: accounts.length });
    setBusy(false);
    if (error) return Alert.alert('Error', error.message);
    setForm(blank);
    load();
  };

  const remove = (a: BankAccount) => Alert.alert('Remove account?', `${a.purpose} — ${a.bank_name}`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: async () => { await supabase.from('giving_accounts').delete().eq('id', a.id); load(); } },
  ]);

  const section = (kind: Kind, title: string, hint: string) => {
    const list = accounts.filter((a) => a.kind === kind);
    return (
      <>
        <Label>{title}</Label>
        <Body muted>{hint}</Body>
        <View style={{ height: spacing.sm }} />
        {list.length === 0 && <Card><Body muted>None yet. Add one below.</Body></Card>}
        {list.map((a) => (
          <Card key={a.id}>
            <Text style={{ color: colors.goldDark, fontWeight: '800', fontSize: 12 }}>{a.purpose.toUpperCase()}</Text>
            <H2>{a.account_number} · {a.bank_name}</H2>
            <Body muted>{a.account_name}</Body>
            <View style={{ flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm }}>
              <Text style={{ color: colors.navy, fontWeight: '700' }} onPress={() => setForm({ ...a, note: a.note ?? '' })}>Edit</Text>
              <Text style={{ color: colors.danger, fontWeight: '700' }} onPress={() => remove(a)}>Remove</Text>
            </View>
          </Card>
        ))}
      </>
    );
  };

  return (
    <AdminOnly>
      <Screen>
        {section('giving', 'Giving accounts', 'Shown on the Give screen for tithes, offerings, projects…')}
        {section('books', 'Ebook payment account', 'Shown when members buy an ebook.')}

        <Card style={{ marginTop: spacing.md }}>
          <H2>{form.id ? 'Edit account' : 'Add an account'}</H2>
          <Text style={{ color: colors.goldDark, fontWeight: '700', fontSize: 12, marginBottom: 6 }}>USED FOR</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
            <Chip label="Giving" active={form.kind === 'giving'} onPress={() => setForm((f) => ({ ...f, kind: 'giving' }))} />
            <Chip label="Ebook payments" active={form.kind === 'books'} onPress={() => setForm((f) => ({ ...f, kind: 'books' }))} />
          </View>
          <Field label="Purpose" placeholder={form.kind === 'books' ? 'e.g. Ebook purchases' : 'e.g. Tithes & Offering'} value={form.purpose} onChangeText={set('purpose')} />
          <Field label="Bank name" placeholder="e.g. GTBank" value={form.bank_name} onChangeText={set('bank_name')} />
          <Field label="Account name" value={form.account_name} onChangeText={set('account_name')} />
          <Field label="Account number" value={form.account_number} onChangeText={set('account_number')} keyboardType="number-pad" maxLength={10} />
          <Field label="Note (optional)" placeholder="e.g. Use your name as narration" value={form.note} onChangeText={set('note')} />
          <Button title={form.id ? 'Save changes' : 'Add account'} onPress={save} loading={busy} />
          {form.id && <Button title="Cancel" variant="outline" onPress={() => setForm(blank)} />}
        </Card>
      </Screen>
    </AdminOnly>
  );
}
