import { LIMITS } from '@gezgin/shared';
import { pickAndPrepareImage, type PreparedImage } from '../media/pickImage';

export { PhotoPermissionError } from '../media/pickImage';

/** Square avatar, ≤ 1024 px, EXIF/GPS removed. */
/** Wide cover photo, ≤ 1600 px, EXIF/GPS removed. */
export const pickAndPrepareCover = (): Promise<PreparedImage | null> => pickAndPrepareImage({ maxDimension: 1600, quality: 0.75 });

export const pickAndPrepareAvatar = (): Promise<PreparedImage | null> =>
  pickAndPrepareImage({ maxDimension: LIMITS.avatarMaxDimension, squareCrop: true });
