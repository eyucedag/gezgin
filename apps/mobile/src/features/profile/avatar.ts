import { LIMITS } from '@gezgin/shared';
import { pickAndPrepareImage, type PreparedImage } from '../media/pickImage';

export { PhotoPermissionError } from '../media/pickImage';

/** Square avatar, ≤ 1024 px, EXIF/GPS removed. */
export const pickAndPrepareAvatar = (): Promise<PreparedImage | null> =>
  pickAndPrepareImage({ maxDimension: LIMITS.avatarMaxDimension, squareCrop: true });
