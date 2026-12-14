import { useEffect, useState } from 'react';
import { Alert, Linking } from 'react-native';
import AdminOnly from '@/components/AdminOnly';
import { Body, Button, Card, Field, H2, Screen } from '@/components/ui';
import { loadSettings, saveSettings, Settings } from '@/lib/settings';

export default function ChurchSettings() {
  const [s, setS] = useState<Settings>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Settings) => (v: string) => setS((x) => ({ ...x, [k]: v }));

  useEffect(() => { loadSettings().then(setS); }, []);

  const save = async () => {
    const yt = s.youtube_url?.trim();
    if (yt && !/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(yt)) {
      return Alert.alert('Check the YouTube link', 'It should start with https://www.youtube.com/ (e.g. https://www.youtube.com/@yourchurch)');
    }
    if (s.contact_email?.trim() && !/^\S+@\S+\.\S+$/.test(s.contact_email.trim())) return Alert.alert('Check the email address');
    setBusy(true);
    const { error } = await saveSettings(s);
    setBusy(false);
    if (error) return Alert.alert('Error', error.message);
    Alert.alert('Saved', 'Members will see the updated details.');
  };

  return (
    <AdminOnly>
      <Screen>
        <Card>
          <H2>YouTube channel</H2>
          <Body muted>Shown on the Sermons tab under "Video" so members can watch your services and sermons on YouTube.</Body>
          <Field label="Channel link" placeholder="https://www.youtube.com/@yourchurch" value={s.youtube_url ?? ''} onChangeText={set('youtube_url')} autoCapitalize="none" keyboardType="url" />
          {!!s.youtube_url?.trim() && <Button title="Test link" variant="outline" onPress={() => Linking.openURL(s.youtube_url!.trim())} />}
        </Card>
        <Card>
          <H2>Contact details</H2>
          <Body muted>Used by the "Contact the Church" button on the More tab.</Body>
          <Field label="Email" value={s.contact_email ?? ''} onChangeText={set('contact_email')} autoCapitalize="none" keyboardType="email-address" />
          <Field label="Phone (optional)" value={s.contact_phone ?? ''} onChangeText={set('contact_phone')} keyboardType="phone-pad" />
        </Card>
        <Button title="Save settings" onPress={save} loading={busy} />
      </Screen>
    </AdminOnly>
  );
}
