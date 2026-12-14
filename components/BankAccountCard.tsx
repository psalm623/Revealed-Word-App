import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card } from './ui';
import { BankAccount } from '@/lib/payments';
import { colors, spacing } from '@/lib/theme';

/** A bank account with a big, easy-to-read number and a Copy button. */
export default function BankAccountCard({ account: a }: { account: BankAccount }) {
  const copy = async () => {
    await Clipboard.setStringAsync(a.account_number);
    Alert.alert('Copied', `${a.account_number} (${a.bank_name}) copied. Paste it in your bank app.`);
  };
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={s.purpose}>{a.purpose.toUpperCase()}</Text>
          <Text style={s.number} selectable>{a.account_number}</Text>
          <Text style={s.name}>{a.account_name}</Text>
          <Text style={s.bank}>{a.bank_name}</Text>
          {a.note && <Text style={s.note}>{a.note}</Text>}
        </View>
        <Pressable onPress={copy} style={({ pressed }) => [s.copy, { opacity: pressed ? 0.7 : 1 }]}>
          <Ionicons name="copy-outline" size={18} color={colors.navyDeep} />
          <Text style={s.copyText}>Copy</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  purpose: { color: colors.goldDark, fontWeight: '800', fontSize: 12, letterSpacing: 1.2 },
  number: { color: colors.navy, fontSize: 26, fontWeight: '800', letterSpacing: 2, marginTop: 4 },
  name: { color: colors.text, fontWeight: '600', marginTop: 2 },
  bank: { color: colors.muted, marginTop: 2 },
  note: { color: colors.muted, fontStyle: 'italic', marginTop: spacing.sm },
  copy: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.goldLight, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  copyText: { color: colors.navyDeep, fontWeight: '800', marginLeft: 4 },
});
