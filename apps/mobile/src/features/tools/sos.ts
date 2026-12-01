/**
 * Morse "SOS" (· · · – – – · · ·) as on/off durations in ms.
 * Unit = one dot. Dash = 3 units, gap inside a letter = 1, between letters = 3, between repetitions = 7.
 */
export function sosPattern(unitMs = 250): { on: boolean; ms: number }[] {
  const out: { on: boolean; ms: number }[] = [];
  const letter = (dashes: boolean) => {
    for (let i = 0; i < 3; i++) {
      out.push({ on: true, ms: (dashes ? 3 : 1) * unitMs });
      out.push({ on: false, ms: (i < 2 ? 1 : 3) * unitMs });
    }
  };
  letter(false);
  letter(true);
  letter(false);
  // the last letter gap becomes the word gap
  const last = out[out.length - 1];
  if (last) last.ms = 7 * unitMs;
  return out;
}
