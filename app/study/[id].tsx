import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Body, Card, Divider, H1, H2, Label, Loading, Screen, FeatureCard } from '@/components/ui';
import { fmtDate, StudyOutline, supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

export default function StudyDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [o, setO] = useState<StudyOutline | null>(null);

  useEffect(() => {
    supabase.from('study_outlines').select('*').eq('id', id).single().then(({ data }) => setO(data));
  }, [id]);

  if (!o) return <Loading />;

  return (
    <Screen>
      <Text style={{ color: colors.goldDark, fontWeight: '700' }}>{fmtDate(o.study_date)}</Text>
      <H1>{o.topic}</H1>

      {o.memory_verse && (
        <FeatureCard>
          <Text style={{ color: colors.goldLight, fontWeight: '700', marginBottom: 4 }}>MEMORY VERSE</Text>
          <Text style={{ color: colors.white, fontSize: 16, fontStyle: 'italic', lineHeight: 24 }}>{o.memory_verse}</Text>
        </FeatureCard>
      )}
      {o.bible_reading && (<><Label>Bible Reading</Label><Body>{o.bible_reading}</Body><Divider /></>)}
      {o.introduction && (<><Label>Introduction</Label><Body>{o.introduction}</Body><Divider /></>)}

      {o.points?.map((p, i) => (
        <Card key={i}>
          <H2>{i + 1}. {p.heading}</H2>
          <Body>{p.content}</Body>
          {p.scriptures ? <Text style={{ color: colors.goldDark, marginTop: spacing.sm, fontWeight: '600' }}>📖 {p.scriptures}</Text> : null}
        </Card>
      ))}

      {o.questions?.length > 0 && (
        <>
          <Label>Discussion Questions</Label>
          {o.questions.map((q, i) => (
            <View key={i} style={{ flexDirection: 'row', marginBottom: spacing.sm }}>
              <Text style={{ fontWeight: '800', color: colors.gold, width: 24 }}>{i + 1}.</Text>
              <View style={{ flex: 1 }}><Body>{q}</Body></View>
            </View>
          ))}
          <Divider />
        </>
      )}
      {o.conclusion && (<><Label>Conclusion</Label><Body>{o.conclusion}</Body></>)}
    </Screen>
  );
}
