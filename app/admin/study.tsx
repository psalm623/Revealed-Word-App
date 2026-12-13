import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Button, Card, Field, H2, Label, Screen } from '@/components/ui';
import { fmtDate, StudyOutline, StudyPoint, supabase, today } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

const nextSunday = () => {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

type Form = {
  id?: string; study_date: string; topic: string; memory_verse: string; bible_reading: string;
  introduction: string; conclusion: string; points: StudyPoint[]; questions: string[];
};
const blank = (): Form => ({
  study_date: nextSunday(), topic: '', memory_verse: '', bible_reading: '', introduction: '', conclusion: '',
  points: [{ heading: '', content: '', scriptures: '' }], questions: [''],
});

export default function StudyEditor() {
  const [f, setF] = useState<Form>(blank());
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<StudyOutline[]>([]);
  const set = (k: keyof Form) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const load = () => supabase.from('study_outlines').select('*').order('study_date', { ascending: false }).limit(20).then(({ data }) => setRecent(data ?? []));
  useEffect(() => { load(); }, []);

  const setPoint = (i: number, k: keyof StudyPoint, v: string) =>
    setF((x) => ({ ...x, points: x.points.map((p, j) => (j === i ? { ...p, [k]: v } : p)) }));
  const setQ = (i: number, v: string) => setF((x) => ({ ...x, questions: x.questions.map((q, j) => (j === i ? v : q)) }));

  const save = async () => {
    if (!f.topic.trim()) return Alert.alert('Topic is required');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.study_date)) return Alert.alert('Date must be YYYY-MM-DD');
    setBusy(true);
    const { id, ...rest } = f;
    const payload = {
      ...rest,
      points: rest.points.filter((p) => p.heading.trim() || p.content.trim()),
      questions: rest.questions.map((q) => q.trim()).filter(Boolean),
    };
    const { error } = id
      ? await supabase.from('study_outlines').update(payload).eq('id', id)
      : await supabase.from('study_outlines').insert(payload);
    setBusy(false);
    if (error) return Alert.alert('Error', error.message);
    Alert.alert('Saved', 'Study outline published.');
    setF(blank());
    load();
  };

  return (
    <AdminOnly>
      <Screen>
        <Field label="Sunday date (YYYY-MM-DD)" value={f.study_date} onChangeText={set('study_date')} />
        <Field label="Topic" value={f.topic} onChangeText={set('topic')} />
        <Field label="Memory verse" value={f.memory_verse} onChangeText={set('memory_verse')} multiline />
        <Field label="Bible reading" placeholder="e.g. Romans 8:1-17" value={f.bible_reading} onChangeText={set('bible_reading')} />
        <Field label="Introduction" value={f.introduction} onChangeText={set('introduction')} multiline />

        <Label>Outline points</Label>
        {f.points.map((p, i) => (
          <Card key={i}>
            <H2>Point {i + 1}</H2>
            <Field label="Heading" value={p.heading} onChangeText={(v) => setPoint(i, 'heading', v)} />
            <Field label="Content" value={p.content} onChangeText={(v) => setPoint(i, 'content', v)} multiline />
            <Field label="Supporting scriptures" value={p.scriptures ?? ''} onChangeText={(v) => setPoint(i, 'scriptures', v)} />
            {f.points.length > 1 && (
              <Text style={{ color: colors.danger, textAlign: 'right' }} onPress={() => setF((x) => ({ ...x, points: x.points.filter((_, j) => j !== i) }))}>Remove point</Text>
            )}
          </Card>
        ))}
        <Button title="+ Add point" variant="outline" onPress={() => setF((x) => ({ ...x, points: [...x.points, { heading: '', content: '', scriptures: '' }] }))} />

        <View style={{ height: spacing.md }} />
        <Label>Discussion questions</Label>
        {f.questions.map((q, i) => (
          <Field key={i} label={`Question ${i + 1}`} value={q} onChangeText={(v) => setQ(i, v)} />
        ))}
        <Button title="+ Add question" variant="outline" onPress={() => setF((x) => ({ ...x, questions: [...x.questions, ''] }))} />

        <View style={{ height: spacing.md }} />
        <Field label="Conclusion" value={f.conclusion} onChangeText={set('conclusion')} multiline />
        <Button title={f.id ? 'Update Outline' : 'Publish Outline'} onPress={save} loading={busy} />
        {f.id && <Button title="Cancel editing" variant="outline" onPress={() => setF(blank())} />}

        <Label>Previous outlines (tap to edit)</Label>
        {recent.map((o) => (
          <Pressable key={o.id} onPress={() => setF({
            id: o.id, study_date: o.study_date, topic: o.topic, memory_verse: o.memory_verse ?? '', bible_reading: o.bible_reading ?? '',
            introduction: o.introduction ?? '', conclusion: o.conclusion ?? '',
            points: o.points?.length ? o.points : blank().points, questions: o.questions?.length ? o.questions : [''],
          })}>
            <Card>
              <Text style={{ color: o.study_date > today() ? colors.success : colors.goldDark, fontWeight: '700' }}>{fmtDate(o.study_date)}</Text>
              <Text style={{ color: colors.navy, fontWeight: '600' }}>{o.topic}</Text>
            </Card>
          </Pressable>
        ))}
      </Screen>
    </AdminOnly>
  );
}
