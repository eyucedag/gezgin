import { filterPeople } from '../filterPeople';

const people = [
  { id: '1', username: 'ayse_gezgin', display_name: 'Ayşe Y.', avatar_path: null, is_private: false },
  { id: '2', username: 'bora.ist', display_name: 'Bora İ.', avatar_path: null, is_private: true },
  { id: '3', username: 'cem', display_name: 'Cem Kaya', avatar_path: null, is_private: false },
];

describe('filterPeople', () => {
  it('matches names without Turkish letters and case', () => {
    expect(filterPeople(people, 'ayse').map((p) => p.id)).toEqual(['1']);
    expect(filterPeople(people, 'BORA İ').map((p) => p.id)).toEqual(['2']);
  });
  it('matches usernames, with or without @', () => {
    expect(filterPeople(people, '@bora.ist').map((p) => p.id)).toEqual(['2']);
    expect(filterPeople(people, 'gezgin').map((p) => p.id)).toEqual(['1']);
  });
  it('needs every word; empty query keeps everyone', () => {
    expect(filterPeople(people, 'cem kaya').map((p) => p.id)).toEqual(['3']);
    expect(filterPeople(people, 'cem bora')).toEqual([]);
    expect(filterPeople(people, '  ')).toHaveLength(3);
  });
});
