import type { PersonRow } from '../social/api';

/** Case- and accent-insensitive match for Turkish names ("ayse" finds "Ayşe", "İSTANBUL" finds "istanbul"). */
export const foldTr = (s: string) =>
  s
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c] ?? c)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** People whose name or username contains the query (all words), in their original order. */
export function filterPeople(people: PersonRow[], query: string): PersonRow[] {
  const words = foldTr(query.trim().replace(/^@/, '')).split(/\s+/).filter(Boolean);
  if (words.length === 0) return people;
  return people.filter((p) => {
    const hay = `${foldTr(p.display_name)} ${foldTr(p.username)}`;
    return words.every((w) => hay.includes(w));
  });
}
