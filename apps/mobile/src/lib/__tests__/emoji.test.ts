import { splitEmoji } from '../emoji';

const emojiRuns = (s: string) => splitEmoji(s).filter((p) => p.emoji).map((p) => p.text);

describe('splitEmoji', () => {
  it('keeps plain text as one part', () => {
    expect(splitEmoji('Merhaba dünya')).toEqual([{ text: 'Merhaba dünya', emoji: false }]);
  });

  it('finds VS16 emoji that the app font draws in one colour', () => {
    expect(emojiRuns('Çok güzel ❤️ ve ☀️ ama ⚠️')).toEqual(['❤️', '☀️', '⚠️']);
  });

  it('leaves text-style symbols (arrows, ™ without VS16) alone', () => {
    expect(emojiRuns('A → B ↔ C ™ 1. sırada')).toEqual([]);
  });

  it('keeps joined sequences, skin tones, flags and keycaps whole', () => {
    expect(emojiRuns('a👩‍❤️‍👨b')).toEqual(['👩‍❤️‍👨']);
    expect(emojiRuns('a❤️‍🔥b')).toEqual(['❤️‍🔥']);
    expect(emojiRuns('a👍🏽b')).toEqual(['👍🏽']);
    expect(emojiRuns('a🇹🇷b')).toEqual(['🇹🇷']);
    expect(emojiRuns('a1️⃣b')).toEqual(['1️⃣']);
  });

  it('includes default-emoji symbols and keeps the text order', () => {
    const parts = splitEmoji('⭐ harika😀!');
    expect(parts.map((p) => p.text).join('')).toBe('⭐ harika😀!');
    expect(parts.filter((p) => p.emoji).map((p) => p.text)).toEqual(['⭐', '😀']);
  });
});
