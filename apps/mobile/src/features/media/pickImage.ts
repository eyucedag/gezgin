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

export interface PickedAsset {
  uri: string;
  width: number;
  height: number;
}

/** Asks for photo library access and lets the user pick one image. */
export async function pickImageAsset(opts: { squareCrop?: boolean } = {}): Promise<PickedAsset | null> {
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
  return asset ? { uri: asset.uri, width: asset.width, height: asset.height } : null;
}

/** Resizes (longest side ≤ maxDimension) and re-encodes as JPEG, which drops EXIF metadata (incl. GPS). */
export async function prepareImage(asset: PickedAsset, maxDimension: number, quality = 0.8): Promise<PreparedImage> {
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > maxDimension) {
    ctx.resize(asset.width >= asset.height ? { width: maxDimension } : { height: maxDimension });
  }
  const rendered = await ctx.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: quality });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

export async function pickAndPrepareImage(opts: { maxDimension: number; squareCrop?: boolean; quality?: number }): Promise<PreparedImage | null> {
  const asset = await pickImageAsset({ squareCrop: opts.squareCrop });
  return asset ? prepareImage(asset, opts.maxDimension, opts.quality) : null;
}

/** Uploads a prepared JPEG to `<bucket>/<userId>/<name ?? timestamp>.jpg` and returns the storage path. */
export async function uploadJpeg(bucket: string, userId: string, localUri: string, maxBytes: number, name?: string): Promise<string> {
  const body = await new File(localUri).arrayBuffer();
  if (body.byteLength > maxBytes) throw new PhotoTooLargeError('image too large');
  const path = `${userId}/${name ?? Date.now()}.jpg`;
  const { error } = await requireSupabase().storage.from(bucket).upload(path, body, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}
