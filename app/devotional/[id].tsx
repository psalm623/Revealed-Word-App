import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Share, Text, View } from 'react-native';
import { Body, Button, Card, Divider, H1, Label, Loading, Screen, FeatureCard } from '@/components/ui';
import { Devotional, fmtDate, supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

export default function DevotionalDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [d, setD] = useState<Devotional | null>(null);
  const [read, setRead] = useState(false);

  useEffect(() => {
    supabase.from('devotionals').select('*').eq('id', id).single().then(({ data }) => setD(data));
    supabase.from('devotional_reads').select('devotional_id').eq('devotional_id', id).maybeSingle().then(({ data }) => setRead(!!data));
  }, [id]);

  if (!d) return <Loading />;

  const markRead = async () => {
    const { error } = await supabase.from('devotional_reads').upsert({ devotional_id: d.id });
    if (!error) setRead(true);
  };

  const share = () =>
    Share.share({ message: `${d.title}\n${d.scripture_ref ?? ''}\n\n${d.scripture_text ?? ''}\n\n${d.body}\n\n— Revealed Word of God Global Ministry` });

  return (
    <Screen>
      <Text style={{ color: colors.goldDark, fontWeight: '700' }}>{fmtDate(d.date)}</Text>
      <H1>{d.title}</H1>
      {(d.scripture_ref || d.scripture_text) && (
        <FeatureCard>
          {d.scripture_text && <Text style={{ color: colors.white, fontSize: 17, fontStyle: 'italic', lineHeight: 26 }}>"{d.scripture_text}"</Text>}
          {d.scripture_ref && <Text style={{ color: colors.goldLight, fontWeight: '700', marginTop: spacing.sm, textAlign: 'right' }}>— {d.scripture_ref}</Text>}
        </FeatureCard>
      )}
      <Body>{d.body}</Body>
      {d.prayer && (<><Divider /><Label>Prayer</Label><Body>{d.prayer}</Body></>)}
      {d.confession && (<><Divider /><Label>Confession</Label><Body>{d.confession}</Body></>)}
      <View style={{ marginTop: spacing.lg }}>
        <Button title={read ? '✓ Marked as read' : 'Mark as read'} onPress={markRead} disabled={read} />
        <Button title="Share" variant="outline" onPress={share} />
      </View>
    </Screen>
  );
}
