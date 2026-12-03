import { describe, expect, it } from 'vitest';
import { hashtagsOf, isValidHashtag, normalizeHashtag, splitHashtags } from './hashtags';

describe('hashtags', () => {
  it('finds Turkish tags and lower-cases them with tr-TR rules', () => {
    expect(hashtagsOf('Bugün #Kaçkar ve #IĞDIR yolundayız #İzmir')).toEqual(['kaçkar', 'ığdır', 'izmir']);
  });
  it('ignores tags glued to words, URLs and entities, digits-only and too short tags', () => {
    expect(hashtagsOf('a#b test#tag https://x.com/#frag &#39; #1234 #_ #a')).toEqual([]);
  });
  it('dedupes and keeps at most 10', () => {
    const text = Array.from({ length: 12 }, (_, i) => `#etiket${i} #Etiket${i}`).join(' ');
    expect(hashtagsOf(text)).toHaveLength(10);
    expect(hashtagsOf('#kamp #KAMP')).toEqual(['kamp']);
  });
  it('does not take a tag longer than 40 characters', () => {
    expect(hashtagsOf(`#${'a'.repeat(41)}`)).toEqual([]);
    expect(hashtagsOf(`#${'a'.repeat(40)}`)).toHaveLength(1);
  });
  it('splits text around tags, keeping the original spelling', () => {
    expect(splitHashtags('Yol #Likya, güzel')).toEqual([
      { kind: 'text', text: 'Yol ' },
      { kind: 'tag', text: '#Likya', tag: 'likya' },
      { kind: 'text', text: ', güzel' },
    ]);
    expect(splitHashtags('#kamp')).toEqual([{ kind: 'tag', text: '#kamp', tag: 'kamp' }]);
  });
  it('validates and normalizes a single tag', () => {
    expect(isValidHashtag('Kaçkar')).toBe(true);
    expect(isValidHashtag('12')).toBe(false);
    expect(isValidHashtag('a b')).toBe(false);
    expect(normalizeHashtag('#ILGAZ')).toBe('ılgaz');
  });
});
