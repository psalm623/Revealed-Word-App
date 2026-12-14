import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Body, Button, Card, Chip, Divider, FeatureCard, Field, H2, Label, Screen } from '@/components/ui';
import {
  datesFor, defaultStart, DevotionalRow, Kind, missingDates, parseDevotionals, parseStudies, PERIODS, StudyRow, templateCsv,
} from '@/lib/bulk';
import { fmtDate, supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

type Preview = { rows: (DevotionalRow | StudyRow)[]; errors: string[]; missing: string[]; fileName: string };

export default function BulkUpload() {
  const [kind, setKind] = useState<Kind>('devotional');
  const [months, setMonths] = useState<number>(3);
  const [start, setStart] = useState(defaultStart());
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);

  const validStart = /^\d{4}-\d{2}-\d{2}$/.test(start);
  const total = validStart ? datesFor(kind, start, months).length : 0;
  const what = kind === 'devotional' ? 'devotionals' : 'Sunday outlines';

  const reset = (fn: () => void) => { fn(); setPreview(null); };

  const downloadTemplate = async () => {
    if (!validStart) return Alert.alert('Start date must be YYYY-MM-DD');
    const name = `${kind === 'devotional' ? 'devotionals' : 'sunday-study'}-${start}-${months}m.csv`;
    const path = `${FileSystem.cacheDirectory}${name}`;
    await FileSystem.writeAsStringAsync(path, templateCsv(kind, start, months));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(path, { mimeType: 'text/csv', dialogTitle: 'Save or send the template', UTI: 'public.comma-separated-values-text' });
    } else {
      Alert.alert('Saved', path);
    }
  };

  const pickFile = async () => {
    if (!validStart) return Alert.alert('Start date must be YYYY-MM-DD');
    const res = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel'], copyToCacheDirectory: true });
    if (res.canceled) return;
    const asset = res.assets[0];
    if (/\.xlsx?$/i.test(asset.name)) return Alert.alert('Save as CSV', 'In Excel or Google Sheets choose File → Save as / Download → CSV, then upload that file.');
    const text = await FileSystem.readAsStringAsync(asset.uri);
    const parsed = kind === 'devotional' ? parseDevotionals(text) : parseStudies(text);
    const dates = parsed.rows.map((r) => ('date' in r ? r.date : r.study_date));
    setPreview({ ...parsed, missing: missingDates(kind, start, months, dates), fileName: asset.name });
  };

  const publish = async () => {
    if (!preview || preview.rows.length === 0) return;
    setBusy(true);
    const table = kind === 'devotional' ? 'devotionals' : 'study_outlines';
    const onConflict = kind === 'devotional' ? 'date' : 'study_date';
    // Send in chunks so a full year (365 rows) doesn't hit request limits.
    for (let i = 0; i < preview.rows.length; i += 50) {
      const { error } = await supabase.from(table).upsert(preview.rows.slice(i, i + 50), { onConflict });
      if (error) {
        setBusy(false);
        return Alert.alert('Upload stopped', `${i} saved before an error: ${error.message}`);
      }
    }
    setBusy(false);
    Alert.alert('Published 🎉', `${preview.rows.length} ${what} saved. Each one appears to members on its date.`);
    setPreview(null);
  };

  return (
    <AdminOnly>
      <Screen>
        <FeatureCard>
          <Text style={{ color: colors.goldLight, fontWeight: '800', fontSize: 16 }}>Upload many at once</Text>
          <Text style={{ color: '#D7DEEA', marginTop: 6, lineHeight: 20 }}>
            1. Choose what and for how long  2. Download the template  3. Fill it in Excel or Google Sheets and save as CSV  4. Upload and publish
          </Text>
        </FeatureCard>

        <Label>What are you uploading?</Label>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          <Chip label="Daily Devotional" active={kind === 'devotional'} onPress={() => reset(() => setKind('devotional'))} />
          <Chip label="Sunday Scriptural Study" active={kind === 'study'} onPress={() => reset(() => setKind('study'))} />
        </View>

        <Label>Period</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {PERIODS.map((p) => <Chip key={p.months} label={p.label} active={months === p.months} onPress={() => reset(() => setMonths(p.months))} />)}
        </View>

        <Field label="Start date (YYYY-MM-DD)" value={start} onChangeText={(t) => reset(() => setStart(t))} autoCapitalize="none" />
        {validStart && (
          <Body muted>
            {total} {what} needed{kind === 'study' ? ' (every Sunday)' : ''}, from {fmtDate(datesFor(kind, start, months)[0] ?? start)} to {fmtDate(datesFor(kind, start, months).at(-1) ?? start)}.
          </Body>
        )}

        <View style={{ marginTop: spacing.md }}>
          <Button title="⬇  Download template" variant="outline" onPress={downloadTemplate} />
          <Button title="⬆  Upload filled CSV" onPress={pickFile} />
        </View>

        {kind === 'study' && (
          <Body muted>Tip: put up to 5 points per outline. In the "questions" column, separate questions with a | sign.</Body>
        )}

        {preview && (
          <Card style={{ marginTop: spacing.md }}>
            <H2>Preview: {preview.fileName}</H2>
            <Text style={{ color: colors.success, fontWeight: '800', marginTop: 4 }}>✓ {preview.rows.length} ready to publish</Text>
            {preview.missing.length > 0 && (
              <Text style={{ color: colors.goldDark, fontWeight: '700', marginTop: 4 }}>
                ⚠ {preview.missing.length} date{preview.missing.length === 1 ? '' : 's'} in this period have nothing: {preview.missing.slice(0, 6).map(fmtDate).join(', ')}{preview.missing.length > 6 ? '…' : ''}
              </Text>
            )}
            {preview.errors.length > 0 && (
              <View style={{ marginTop: spacing.sm }}>
                <Text style={{ color: colors.danger, fontWeight: '800' }}>✕ {preview.errors.length} row{preview.errors.length === 1 ? '' : 's'} need fixing (they won't be uploaded):</Text>
                {preview.errors.slice(0, 8).map((e, i) => <Text key={i} style={{ color: colors.danger, marginTop: 2 }}>• {e}</Text>)}
                {preview.errors.length > 8 && <Text style={{ color: colors.danger }}>…and {preview.errors.length - 8} more</Text>}
              </View>
            )}
            <Divider />
            {preview.rows.slice(0, 5).map((r, i) => (
              <Text key={i} style={{ color: colors.navy, marginBottom: 4 }} numberOfLines={1}>
                <Text style={{ fontWeight: '800' }}>{fmtDate('date' in r ? r.date : r.study_date)}</Text>  {'title' in r ? r.title : r.topic}
              </Text>
            ))}
            {preview.rows.length > 5 && <Body muted>…and {preview.rows.length - 5} more</Body>}
            <View style={{ marginTop: spacing.sm }}>
              <Button title={`Publish ${preview.rows.length} ${what}`} onPress={publish} loading={busy} disabled={preview.rows.length === 0} />
              <Body muted>Existing entries on the same dates will be replaced.</Body>
            </View>
          </Card>
        )}
      </Screen>
    </AdminOnly>
  );
}
