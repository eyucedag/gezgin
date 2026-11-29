import { LIMITS } from '@gezgin/shared';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export interface PreparedImage {
  uri: string;
  width: number;
  height: number;
}

export class PhotoPermissionError extends Error {}

/**
 * Lets the user pick one photo and prepares it for upload:
 * resized to at most 1024 px and re-encoded as JPEG, which drops EXIF metadata (incl. GPS).
 */
export async function pickAndPrepareAvatar(): Promise<PreparedImage | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new PhotoPermissionError('photo permission denied');

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
    exif: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const ctx = ImageManipulator.manipulate(asset.uri);
  const longest = Math.max(asset.width, asset.height);
  if (longest > LIMITS.avatarMaxDimension) {
    ctx.resize(asset.width >= asset.height ? { width: LIMITS.avatarMaxDimension } : { height: LIMITS.avatarMaxDimension });
  }
  const rendered = await ctx.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}
