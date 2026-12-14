import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { supabase } from './supabase';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Streams a picked file from disk to Supabase Storage (large files don't need to fit in memory).
 * Returns the storage path inside the bucket.
 */
export async function uploadToBucket(bucket: string, folder: string, asset: DocumentPicker.DocumentPickerAsset, fallbackType: string) {
  const { data: { session } } = await supabase.auth.getSession();
  const ext = asset.name.includes('.') ? asset.name.split('.').pop() : fallbackType.split('/')[1];
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const res = await FileSystem.uploadAsync(`${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`, asset.uri, {
    httpMethod: 'POST',
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers: {
      Authorization: `Bearer ${session?.access_token}`,
      apikey: ANON,
      'Content-Type': asset.mimeType ?? fallbackType,
      'x-upsert': 'false',
    },
  });
  if (res.status >= 300) throw new Error(`Upload failed (${res.status}): ${res.body}`);
  return path;
}

export const publicUrl = (bucket: string, path: string) => supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
