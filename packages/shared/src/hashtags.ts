/**
 * "#etiket" hashtags in post texts. Same rule as private.hashtags_of in migration 0041:
 * 2–40 letters (Turkish included), digits or "_", not only digits/"_", not glued to a word, "&" or "/"
 * (so e-mail-like text, "&#39;" and URL fragments are not tags). At most 10 per text, stored lower-cased (tr-TR).
 */
const TAG_CHARS = 'A-Za-z0-9_çğıöşüÇĞİÖŞÜâîûÂÎÛ';
export const HASHTAG_RE = new RegExp(`(^|[^${TAG_CHARS}&/])#([${TAG_CHARS}]{2,40})(?![${TAG_CHARS}])`, 'g');
export const HASHTAGS_MAX = 10;

export function normalizeHashtag(tag: string): string {
  return tag.replace(/^#/, '').toLocaleLowerCase('tr-TR');
}

export function isValidHashtag(tag: string): boolean {
  return new RegExp(`^[${TAG_CHARS}]{2,40}$`).test(tag) && !/^[0-9_]+$/.test(tag);
}

export type HashtagPart = { kind: 'text'; text: string } | { kind: 'tag'; text: string; tag: string };

/** Splits a text into plain parts and hashtags (`tag` is the normalized form used in links). */
export function splitHashtags(text: string): HashtagPart[] {
  const parts: HashtagPart[] = [];
  let last = 0;
  for (const m of text.matchAll(HASHTAG_RE)) {
    const raw = m[2] ?? '';
    if (!isValidHashtag(raw)) continue;
    const start = (m.index ?? 0) + (m[1] ?? '').length;
    if (start > last) parts.push({ kind: 'text', text: text.slice(last, start) });
    parts.push({ kind: 'tag', text: `#${raw}`, tag: normalizeHashtag(raw) });
    last = start + raw.length + 1;
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
  return parts;
}

/** The distinct normalized tags of a text (first 10). */
export function hashtagsOf(text: string): string[] {
  const out: string[] = [];
  for (const p of splitHashtags(text)) {
    if (p.kind === 'tag' && !out.includes(p.tag)) out.push(p.tag);
    if (out.length === HASHTAGS_MAX) break;
  }
  return out;
}
