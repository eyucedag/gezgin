import { Backpack, CloudSun, Compass, Droplets, HeartPulse, PawPrint, Siren, Tent, type LucideIcon } from 'lucide-react-native';

/** Built-in guides. The texts live in the locale files (`guides.items.<id>.*`), so they work without internet. */
export const GUIDES = [
  { id: 'before_you_go', icon: Backpack },
  { id: 'weather', icon: CloudSun },
  { id: 'water', icon: Droplets },
  { id: 'camp', icon: Tent },
  { id: 'lost', icon: Compass },
  { id: 'wildlife', icon: PawPrint },
  { id: 'first_aid', icon: HeartPulse },
  { id: 'emergency', icon: Siren },
] as const satisfies readonly { id: string; icon: LucideIcon }[];

export type GuideId = (typeof GUIDES)[number]['id'];

export const isGuideId = (id: string | undefined): id is GuideId => GUIDES.some((g) => g.id === id);

/** Number of sections a guide has: counts h1, h2 … until a heading is missing. */
export function sectionCount(has: (key: string) => boolean, id: GuideId): number {
  let n = 0;
  while (has(`guides.items.${id}.h${n + 1}`)) n += 1;
  return n;
}
