import { completeMention, splitMentions, trailingMention } from '../mentions';

describe('mentions', () => {
  it('splits text and mentions', () => {
    expect(splitMentions('Kaş\'ta @Bora ile, mail a@b.co değil.')).toEqual([
      { kind: 'text', text: "Kaş'ta " },
      { kind: 'mention', text: '@Bora', username: 'bora' },
      { kind: 'text', text: ' ile, mail a@b.co değil.' },
    ]);
  });
  it('finds and completes the mention being typed', () => {
    expect(trailingMention('Selam @bo')).toBe('bo');
    expect(trailingMention('Selam @')).toBe('');
    expect(trailingMention('mail a@bo')).toBeNull();
    expect(completeMention('Selam @bo', 'bora')).toBe('Selam @bora ');
  });
});
