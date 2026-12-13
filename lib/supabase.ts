import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'placeholder';

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Refresh tokens only while the app is in the foreground (recommended by Supabase for RN)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export type Devotional = {
  id: string; date: string; title: string; scripture_ref: string | null; scripture_text: string | null;
  body: string; prayer: string | null; confession: string | null;
};
export type StudyPoint = { heading: string; content: string; scriptures?: string };
export type StudyOutline = {
  id: string; study_date: string; topic: string; memory_verse: string | null; bible_reading: string | null;
  introduction: string | null; points: StudyPoint[]; questions: string[]; conclusion: string | null;
};
export type Sermon = {
  id: string; title: string; preacher: string | null; description: string | null;
  media_type: 'audio' | 'video'; media_url: string; preached_on: string;
};
export type Announcement = { id: string; title: string; body: string | null; event_date: string | null; location: string | null };
export type Service = { id: string; name: string; service_date: string; is_open: boolean };

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const fmtDate = (s: string) =>
  new Date(s.length === 10 ? s + 'T00:00:00' : s).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
