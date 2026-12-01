import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { requireSupabase } from '../../lib/supabase';

export interface PreparedImage {
  uri: string;
  width: number;
  height: number;
}

export class PhotoPermissionError extends Error {}
export class PhotoTooLargeError extends Error {}

/**
 * Lets the user pick one image and prepares it for upload: longest side ≤ maxDimension and
 * re-encoded as JPEG, which drops EXIF metadata (including GPS).
 */
export async function pickAndPrepareImage(opts: { maxDimension: number; squareCrop?: boolean; quality?: number }): Promise<PreparedImage | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new PhotoPermissionError('photo permission denied');

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: opts.squareCrop === true,
    ...(opts.squareCrop ? { aspect: [1, 1] as [number, number] } : {}),
    quality: 1,
    exif: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const ctx = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > opts.maxDimension) {
    ctx.resize(asset.width >= asset.height ? { width: opts.maxDimension } : { height: opts.maxDimension });
  }
  const rendered = await ctx.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: opts.quality ?? 0.8 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

/** Uploads a prepared JPEG to `<bucket>/<userId>/<timestamp>.jpg` and returns the storage path. */
export async function uploadJpeg(bucket: string, userId: string, localUri: string, maxBytes: number): Promise<string> {
  const body = await new File(localUri).arrayBuffer();
  if (body.byteLength > maxBytes) throw new PhotoTooLargeError('image too large');
  const path = `${userId}/${Date.now()}.jpg`;
  const { error } = await requireSupabase().storage.from(bucket).upload(path, body, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}
