import { supabase } from './supabase';

export type Settings = { youtube_url?: string | null; contact_email?: string | null; contact_phone?: string | null };

export async function loadSettings(): Promise<Settings> {
  const { data } = await supabase.from('app_settings').select('key, value');
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as Settings;
}

export async function saveSettings(values: Settings) {
  const rows = Object.entries(values).map(([key, value]) => ({ key, value: value?.trim() || null, updated_at: new Date().toISOString() }));
  return supabase.from('app_settings').upsert(rows);
}
