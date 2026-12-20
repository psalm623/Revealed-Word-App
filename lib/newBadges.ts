import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/** "New" counts: items posted since the member last opened that section. Stored per phone. */
export type Section = 'sermons' | 'announcements' | 'ebooks';
const TABLE: Record<Section, string> = { sermons: 'sermons', announcements: 'announcements', ebooks: 'ebooks' };
const key = (s: Section) => `seen-${s}`;

type Counts = Record<Section, number>;
let counts: Counts = { sermons: 0, announcements: 0, ebooks: 0 };
const listeners = new Set<(c: Counts) => void>();
const emit = () => listeners.forEach((l) => l(counts));

async function lastSeen(s: Section): Promise<string> {
  const v = await AsyncStorage.getItem(key(s));
  if (v) return v;
  // First time on this phone: only things from the past week count as new.
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  await AsyncStorage.setItem(key(s), weekAgo);
  return weekAgo;
}

export async function refreshNew() {
  const next = { ...counts };
  await Promise.all(
    (Object.keys(TABLE) as Section[]).map(async (s) => {
      const { count } = await supabase.from(TABLE[s]).select('id', { count: 'exact', head: true }).gt('created_at', await lastSeen(s));
      next[s] = count ?? 0;
    }),
  );
  counts = next;
  emit();
}

export async function markSeen(s: Section) {
  await AsyncStorage.setItem(key(s), new Date().toISOString());
  if (counts[s]) { counts = { ...counts, [s]: 0 }; emit(); }
}

export function useNewCounts(): Counts {
  const [c, setC] = useState(counts);
  useEffect(() => { listeners.add(setC); return () => { listeners.delete(setC); }; }, []);
  return c;
}
