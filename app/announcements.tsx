import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { Body, Card, Empty, H2, Screen } from '@/components/ui';
import { markSeen } from '@/lib/newBadges';
import { Announcement, supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

export default function Announcements() {
  const [items, setItems] = useState<Announcement[]>([]);
  useFocusEffect(useCallback(() => {
    markSeen('announcements');
    supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(50).then(({ data }) => setItems(data ?? []));
  }, []));

  return (
    <Screen>
      {items.length === 0 && <Empty text="No announcements yet." />}
      {items.map((a) => (
        <Card key={a.id}>
          <H2>{a.title}</H2>
          {(a.event_date || a.location) && (
            <Text style={{ color: colors.goldDark, fontWeight: '700', marginBottom: 6 }}>
              {[a.event_date && new Date(a.event_date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }), a.location].filter(Boolean).join(' · ')}
            </Text>
          )}
          {a.body && <Body>{a.body}</Body>}
        </Card>
      ))}
    </Screen>
  );
}
