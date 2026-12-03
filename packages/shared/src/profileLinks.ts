import { z } from 'zod';

/** Kinds of profile links (same list as private.valid_profile_links in migration 0040). */
export const PROFILE_LINK_KINDS = ['website', 'instagram', 'youtube', 'tiktok', 'strava', 'x'] as const;
export type ProfileLinkKind = (typeof PROFILE_LINK_KINDS)[number];
export const PROFILE_LINKS_MAX = 5;

/** Required address start for the platform kinds (the website kind takes any https address). */
const HOST: Record<Exclude<ProfileLinkKind, 'website'>, RegExp> = {
  instagram: /^https:\/\/(www\.)?instagram\.com\//,
  youtube: /^https:\/\/(www\.|m\.)?youtube\.com\//,
  tiktok: /^https:\/\/(www\.)?tiktok\.com\//,
  strava: /^https:\/\/(www\.)?strava\.com\//,
  x: /^https:\/\/(www\.)?(x|twitter)\.com\//,
};

export function isValidProfileLink(kind: ProfileLinkKind, url: string): boolean {
  if (url.length > 200 || !/^https:\/\/[^\s/$.?#][^\s<>"]*$/.test(url)) return false;
  return kind === 'website' ? true : HOST[kind].test(url);
}

export const profileLinkSchema = z
  .object({ kind: z.enum(PROFILE_LINK_KINDS), url: z.string().trim() })
  .refine((l) => isValidProfileLink(l.kind, l.url), { message: 'validation.profileLink.invalid', path: ['url'] });

export const profileLinksSchema = z.array(profileLinkSchema).max(PROFILE_LINKS_MAX);
export type ProfileLink = z.infer<typeof profileLinkSchema>;
