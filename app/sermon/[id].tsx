import { Ionicons } from '@expo/vector-icons';
import { Audio, AVPlaybackStatus, ResizeMode, Video } from 'expo-av';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { Body, Button, Card, H1, Loading, Screen, FeatureCard } from '@/components/ui';
import { fmtDate, Sermon, supabase } from '@/lib/supabase';
import { colors, spacing } from '@/lib/theme';

const mmss = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function SermonDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [s, setS] = useState<Sermon | null>(null);

  useEffect(() => {
    supabase.from('sermons').select('*').eq('id', id).single().then(({ data }) => setS(data));
    // Let sermons keep playing with the phone on silent (iOS) and in the background
    Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: true, shouldDuckAndroid: true });
  }, [id]);

  if (!s) return <Loading />;

  return (
    <Screen>
      {s.media_type === 'video' ? (
        <Video
          source={{ uri: s.media_url }}
          useNativeControls
          resizeMode={ResizeMode.CONTAIN}
          style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000', borderRadius: 12, marginBottom: spacing.md }}
        />
      ) : (
        <AudioPlayer uri={s.media_url} />
      )}
      <H1>{s.title}</H1>
      <Text style={{ color: colors.goldDark, fontWeight: '700', marginBottom: spacing.md }}>
        {[s.preacher, fmtDate(s.preached_on)].filter(Boolean).join(' · ')}
      </Text>
      {s.description && <Body>{s.description}</Body>}
      <View style={{ marginTop: spacing.lg }}>
        <Button title="Share Sermon" variant="outline" onPress={() => Share.share({ message: `${s.title} — ${s.preacher ?? ''}\n${s.media_url}` })} />
      </View>
    </Screen>
  );
}

function AudioPlayer({ uri }: { uri: string }) {
  const sound = useRef<Audio.Sound | null>(null);
  const [status, setStatus] = useState<{ playing: boolean; pos: number; dur: number; loaded: boolean }>({ playing: false, pos: 0, dur: 0, loaded: false });

  useEffect(() => {
    let mounted = true;
    Audio.Sound.createAsync({ uri }, { shouldPlay: false, progressUpdateIntervalMillis: 500 }, (st: AVPlaybackStatus) => {
      if (!mounted || !st.isLoaded) return;
      setStatus({ playing: st.isPlaying, pos: st.positionMillis, dur: st.durationMillis ?? 0, loaded: true });
    }).then(({ sound: snd }) => (sound.current = snd));
    return () => { mounted = false; sound.current?.unloadAsync(); };
  }, [uri]);

  const toggle = () => (status.playing ? sound.current?.pauseAsync() : sound.current?.playAsync());
  const skip = (delta: number) => sound.current?.setPositionAsync(Math.max(0, Math.min(status.dur, status.pos + delta)));
  const pct = status.dur ? status.pos / status.dur : 0;

  return (
    <FeatureCard style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
      <Ionicons name="headset" size={48} color={colors.gold} />
      <View style={{ width: '100%', height: 6, backgroundColor: colors.navyLight, borderRadius: 3, marginTop: spacing.lg }}>
        <View style={{ width: `${pct * 100}%`, height: 6, backgroundColor: colors.gold, borderRadius: 3 }} />
      </View>
      <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Text style={{ color: colors.goldLight }}>{mmss(status.pos)}</Text>
        <Text style={{ color: colors.goldLight }}>{mmss(status.dur)}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 32, marginTop: spacing.md }}>
        <Pressable onPress={() => skip(-15000)}><Ionicons name="play-back" size={32} color={colors.white} /></Pressable>
        <Pressable onPress={toggle} disabled={!status.loaded}>
          <Ionicons name={status.playing ? 'pause-circle' : 'play-circle'} size={72} color={status.loaded ? colors.gold : colors.muted} />
        </Pressable>
        <Pressable onPress={() => skip(30000)}><Ionicons name="play-forward" size={32} color={colors.white} /></Pressable>
      </View>
    </FeatureCard>
  );
}
