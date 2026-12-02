/** "@username" mentions: same pattern as the database (private.notify_mentions). */
export const MENTION_RE = /@([A-Za-z0-9_.]{3,30})/g;

export type TextPart = { kind: 'text'; text: string } | { kind: 'mention'; text: string; username: string };

/** Splits a text into plain parts and @mentions (usernames lower-cased, as stored). */
export function splitMentions(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(MENTION_RE)) {
    const i = m.index ?? 0;
    // an "@" glued to a word (e-mail address) is not a mention
    if (i > 0 && /[A-Za-z0-9_.]/.test(text[i - 1] ?? '')) continue;
    if (i > last) parts.push({ kind: 'text', text: text.slice(last, i) });
    parts.push({ kind: 'mention', text: m[0], username: (m[1] ?? '').toLowerCase().replace(/\.+$/, '') });
    last = i + m[0].length;
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
  return parts;
}

/** The "@partial" being typed at the end of the text, if any (drives the suggestion list). */
export function trailingMention(text: string): string | null {
  const m = /(^|\s)@([A-Za-z0-9_.]{0,30})$/.exec(text);
  return m ? (m[2] ?? '') : null;
}

/** Replaces the trailing "@partial" with "@username ". */
export function completeMention(text: string, username: string): string {
  return text.replace(/@([A-Za-z0-9_.]{0,30})$/, `@${username} `);
}
