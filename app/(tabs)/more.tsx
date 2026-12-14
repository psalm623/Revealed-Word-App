import { Ionicons } from '@expo/vector-icons';
import { Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { Button, Card, Field, H2, Label, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { unregisterPush } from '@/lib/notifications';
import { loadSettings, Settings } from '@/lib/settings';
import { supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

export default function More() {
  const router = useRouter();
  const { profile, session, isAdmin, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [church, setChurch] = useState<Settings>({});
  useFocusEffect(useCallback(() => { loadSettings().then(setChurch); }, []));

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ full_name: name, phone }).eq('id', session!.user.id);
    setSaving(false);
    if (error) return Alert.alert('Error', error.message);
    await refreshProfile();
    Alert.alert('Saved', 'Your profile has been updated.');
  };

  const Row = ({ icon, label, href }: { icon: keyof typeof Ionicons.glyphMap; label: string; href: Href }) => (
    <Pressable onPress={() => router.push(href)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
      <Ionicons name={icon} size={22} color={colors.gold} />
      <Text style={{ flex: 1, marginLeft: spacing.md, fontSize: 16, color: colors.navy, fontWeight: '600' }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );

  return (
    <Screen>
      <Card>
        <Row icon="heart" label="Give" href="/give" />
        <Row icon="library" label="Ebook Store" href="/store" />
        <Row icon="checkmark-done-circle" label="Mark Attendance" href="/attendance" />
        <Row icon="hand-left" label="Prayer Requests" href="/prayer" />
        <Row icon="megaphone" label="Announcements & Events" href="/announcements" />
        {isAdmin && <Row icon="shield-checkmark" label="Admin Dashboard" href="/admin" />}
      </Card>

      <Label>My Profile</Label>
      <Card>
        <Text style={{ color: colors.muted, marginBottom: spacing.md }}>{session?.user.email}{isAdmin ? ' · Admin' : ''}</Text>
        <Field label="Full name" value={name} onChangeText={setName} />
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Button title="Save Profile" onPress={save} loading={saving} />
      </Card>

      <Card>
        <H2>Revealed Word of God Global Ministry</H2>
        <Text style={{ color: colors.muted }}>Nigeria</Text>
        <View style={{ marginTop: spacing.sm }}>
          {church.youtube_url && <Button title="▶  Our YouTube channel" variant="outline" onPress={() => Linking.openURL(church.youtube_url!)} />}
          {church.contact_email && <Button title="✉  Email the church" variant="outline" onPress={() => Linking.openURL(`mailto:${church.contact_email}`)} />}
          {church.contact_phone && <Button title="☎  Call the church" variant="outline" onPress={() => Linking.openURL(`tel:${church.contact_phone!.replace(/\s/g, '')}`)} />}
        </View>
      </Card>

      <Button title="Sign Out" variant="danger" onPress={async () => { await unregisterPush(); await supabase.auth.signOut(); }} />
    </Screen>
  );
}
