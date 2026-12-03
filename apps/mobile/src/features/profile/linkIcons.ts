import type { ProfileLinkKind } from '@gezgin/shared';
import { AtSign, Bike, Camera, Globe, Music, Play, type LucideIcon } from 'lucide-react-native';

/** Generic icons per link kind (no brand logos). */
export const LINK_ICON: Record<ProfileLinkKind, LucideIcon> = {
  website: Globe,
  instagram: Camera,
  youtube: Play,
  tiktok: Music,
  strava: Bike,
  x: AtSign,
};
