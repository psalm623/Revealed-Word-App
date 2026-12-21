import { Ionicons } from '@expo/vector-icons';
import { Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, Switch, Text, View } from 'react-native';
import { Button, Card, Chip, Field, H2, Label, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useNewCounts } from '@/lib/newBadges';
import { unregisterPush } from '@/lib/notifications';
import { applyReminders, fmtTime, loadReminderPrefs, ReminderPrefs } from '@/lib/reminders';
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
  const [prefs, setPrefs] = useState<ReminderPrefs | null>(null);
  const fresh = useNewCounts();
  useFocusEffect(useCallback(() => { loadSettings().then(setChurch); loadReminderPrefs().then(setPrefs); }, []));

  const updatePrefs = async (change: Partial<ReminderPrefs>) => {
    const next = { ...prefs!, ...change };
    setPrefs(next);
    const ok = await applyReminders(next);
    if (!ok) Alert.alert('Notifications are off', 'Allow notifications for Revealed Word in your phone settings to get reminders.');
  };

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ full_name: name, phone }).eq('id', session!.user.id);
    setSaving(false);
    if (error) return Alert.alert('Error', error.message);
    await refreshProfile();
    Alert.alert('Saved', 'Your profile has been updated.');
  };

  const [deleting, setDeleting] = useState(false);
  const deleteAccount = () =>
    Alert.alert(
      'Delete your account?',
      'This permanently deletes your profile, attendance, prayer requests and ebook library. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete permanently',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              const uid = session!.user.id;
              const { data: files } = await supabase.storage.from('payment-proofs').list(uid, { limit: 1000 });
              if (files?.length) await supabase.storage.from('payment-proofs').remove(files.map((f) => `${uid}/${f.name}`));
              await unregisterPush();
              const { error } = await supabase.rpc('delete_my_account');
              if (error) throw error;
              await supabase.auth.signOut();
              Alert.alert('Account deleted', 'Your account and personal data have been removed. God bless you.');
            } catch (e: any) {
              Alert.alert('Could not delete account', e.message ?? 'Please try again.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );

  const Row = ({ icon, label, href, badge }: { icon: keyof typeof Ionicons.glyphMap; label: string; href: Href; badge?: number }) => (
    <Pressable onPress={() => router.push(href)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
      <Ionicons name={icon} size={22} color={colors.gold} />
      <Text style={{ flex: 1, marginLeft: spacing.md, fontSize: 16, color: colors.navy, fontWeight: '600' }}>{label}</Text>
      {!!badge && (
        <View style={{ backgroundColor: colors.gold, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginRight: 8 }}>
          <Text style={{ color: colors.navyDeep, fontSize: 11, fontWeight: '900' }}>{badge} NEW</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );

  return (
    <Screen>
      <Card>
        <Row icon="heart" label="Give" href="/give" />
        <Row icon="library" label="Ebook Store" href="/store" badge={fresh.ebooks} />
        <Row icon="checkmark-done-circle" label="Mark Attendance" href="/attendance" />
        <Row icon="hand-left" label="Prayer Requests" href="/prayer" />
        <Row icon="megaphone" label="Announcements & Events" href="/announcements" badge={fresh.announcements} />
        {isAdmin && <Row icon="shield-checkmark" label="Admin Dashboard" href="/admin" />}
      </Card>

      <Label>Reminders</Label>
      {prefs && (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <H2>Daily devotional</H2>
              <Text style={{ color: colors.muted }}>A reminder every day at {fmtTime(prefs.hour, prefs.minute)}</Text>
            </View>
            <Switch value={prefs.enabled} onValueChange={(v) => updatePrefs({ enabled: v })} trackColor={{ true: colors.gold }} thumbColor={colors.white} />
          </View>
          {prefs.enabled && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.md }}>
              {[5, 6, 7, 8, 12, 18, 21].map((h) => (
                <Chip key={h} label={fmtTime(h, 0)} active={prefs.hour === h && prefs.minute === 0} onPress={() => updatePrefs({ hour: h, minute: 0 })} />
              ))}
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg }}>
            <View style={{ flex: 1 }}>
              <H2>Sunday study</H2>
              <Text style={{ color: colors.muted }}>Sundays at 7:00 AM: outline and attendance</Text>
            </View>
            <Switch value={prefs.sunday} onValueChange={(v) => updatePrefs({ sunday: v })} trackColor={{ true: colors.gold }} thumbColor={colors.white} />
          </View>
        </Card>
      )}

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
      <Pressable onPress={deleteAccount} disabled={deleting} style={{ alignItems: 'center', paddingVertical: spacing.md }}>
        <Text style={{ color: colors.danger, fontWeight: '600' }}>{deleting ? 'Deleting account…' : 'Delete my account'}</Text>
      </Pressable>
    </Screen>
  );
}
