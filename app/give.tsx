import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import BankAccountCard from '@/components/BankAccountCard';
import { Body, Card, Empty, FeatureCard, Label, Screen } from '@/components/ui';
import { BankAccount, loadAccounts } from '@/lib/payments';
import { colors, spacing } from '@/lib/theme';

export default function Give() {
  const [accounts, setAccounts] = useState<BankAccount[] | null>(null);
  useFocusEffect(useCallback(() => {
    loadAccounts('giving').then(setAccounts).catch((e) => { setAccounts([]); Alert.alert('Could not load accounts', e.message); });
  }, []));

  return (
    <Screen>
      <FeatureCard>
        <Ionicons name="heart" size={26} color={colors.gold} />
        <Text style={{ color: colors.white, fontStyle: 'italic', fontSize: 15, lineHeight: 23, marginTop: spacing.sm }}>
          "Every man according as he purposeth in his heart, so let him give; not grudgingly, or of necessity: for God loveth a cheerful giver."
        </Text>
        <Text style={{ color: colors.goldLight, fontWeight: '700', textAlign: 'right', marginTop: spacing.sm }}>— 2 Corinthians 9:7</Text>
      </FeatureCard>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Ionicons name="information-circle" size={20} color={colors.goldDark} />
          <Text style={{ color: colors.navy, fontWeight: '800', marginLeft: 6 }}>How to give</Text>
        </View>
        <Body muted>Tap Copy on an account below, then transfer from your bank app. Please use your name and the purpose (e.g. "Tithe – John Ade") as the narration.</Body>
      </Card>

      {accounts && accounts.length > 0 && <Label>Ministry accounts</Label>}
      {accounts?.map((a) => <BankAccountCard key={a.id} account={a} />)}
      {accounts && accounts.length === 0 && <Empty text="Account details will be posted here soon." />}
    </Screen>
  );
}
