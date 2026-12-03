import { textParts } from '../MentionText';

describe('textParts', () => {
  it('finds mentions and, for posts, hashtags', () => {
    expect(textParts('@bora ile #Kaçkar yolunda', true)).toEqual([
      { kind: 'mention', text: '@bora', username: 'bora' },
      { kind: 'text', text: ' ile ' },
      { kind: 'tag', text: '#Kaçkar', tag: 'kaçkar' },
      { kind: 'text', text: ' yolunda' },
    ]);
  });
  it('leaves hashtags as plain text when not asked (comments)', () => {
    expect(textParts('#kamp güzel', false)).toEqual([{ kind: 'text', text: '#kamp güzel' }]);
  });
});
