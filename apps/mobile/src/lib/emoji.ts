import { Platform } from 'react-native';

/**
 * The app font (Inter) contains plain, single-colour glyphs for some emoji code points (❤ ☀ ⚠ ▶ ↔ ™ ‼ …).
 * Text drawn in Inter then shows them in the text colour, so they change between light and dark mode.
 * Emoji runs are therefore drawn in the platform emoji font, which always has the colour emoji.
 */
export const EMOJI_FONT_FAMILY = Platform.select({ ios: 'Apple Color Emoji', default: 'sans-serif' });

// Symbols in the BMP that are emoji only with VS16 (U+FE0F), e.g. ❤️ ☀️ ⚠️ ▶️ ™️.
const BMP_WITH_VS16 = '[\\u00A9\\u00AE\\u203C\\u2049\\u2122\\u2139\\u2194-\\u21AA\\u2300-\\u23FF\\u24C2\\u25A0-\\u27BF\\u2934\\u2935\\u2B00-\\u2BFF\\u3030\\u303D\\u3297\\u3299]\\uFE0F';
// Symbols in the BMP that are emoji by default (no VS16 needed), e.g. ⬜ ⭐ ✅ ⚡.
const BMP_DEFAULT =
  '[\\u231A\\u231B\\u23E9-\\u23EC\\u23F0\\u23F3\\u25FD\\u25FE\\u2614\\u2615\\u2648-\\u2653\\u267F\\u2693\\u26A1\\u26AA\\u26AB\\u26BD\\u26BE\\u26C4\\u26C5\\u26CE\\u26D4\\u26EA\\u26F2\\u26F3\\u26F5\\u26FA\\u26FD\\u2705\\u270A\\u270B\\u2728\\u274C\\u274E\\u2753-\\u2755\\u2757\\u2795-\\u2797\\u27B0\\u27BF\\u2B1B\\u2B1C\\u2B50\\u2B55]\\uFE0F?';
// U+1F000–U+1FBFF (faces, animals, flags' regional indicators, skin tones …).
const ASTRAL = '[\\uD83C-\\uD83E][\\uDC00-\\uDFFF]\\uFE0F?';
const KEYCAP = '[0-9#*]\\uFE0F?\\u20E3';
const PART = `(?:${KEYCAP}|${BMP_WITH_VS16}|${BMP_DEFAULT}|${ASTRAL})`;
// Joined sequences (👩‍❤️‍👨, ❤️‍🔥), skin tones and tag sequences (🏴 flags) stay in one run.
const RUN = new RegExp(`${PART}(?:\\u200D?${PART}|\\u200D[\\u2600-\\u27BF]\\uFE0F?|\\uDB40[\\uDC20-\\uDC7F])*`, 'g');

export interface TextPart {
  text: string;
  emoji: boolean;
}

/** Splits text into plain runs and emoji runs. */
export function splitEmoji(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(RUN)) {
    const i = m.index ?? 0;
    if (i > last) parts.push({ text: text.slice(last, i), emoji: false });
    parts.push({ text: m[0], emoji: true });
    last = i + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), emoji: false });
  return parts;
}
