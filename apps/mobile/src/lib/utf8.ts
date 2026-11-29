/** Minimal UTF-8 <-> bytes helpers (no dependency; Hermes lacks a guaranteed TextDecoder). */
export const utf8Encode = (input: string): Uint8Array => {
  const out: number[] = [];
  for (const ch of input) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  return Uint8Array.from(out);
};

export const utf8Decode = (bytes: Uint8Array): string => {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++] ?? 0;
    let cp: number;
    if (b0 < 0x80) cp = b0;
    else if (b0 >> 5 === 0x6) cp = ((b0 & 31) << 6) | ((bytes[i++] ?? 0) & 63);
    else if (b0 >> 4 === 0xe) cp = ((b0 & 15) << 12) | (((bytes[i++] ?? 0) & 63) << 6) | ((bytes[i++] ?? 0) & 63);
    else
      cp =
        ((b0 & 7) << 18) |
        (((bytes[i++] ?? 0) & 63) << 12) |
        (((bytes[i++] ?? 0) & 63) << 6) |
        ((bytes[i++] ?? 0) & 63);
    out += String.fromCodePoint(cp);
  }
  return out;
};
