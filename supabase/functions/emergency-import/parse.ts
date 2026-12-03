// Pure helpers for the emergency import (tested with node --experimental-strip-types parse.test.mjs).

export const KINDS = ['hospital', 'health_center', 'pharmacy', 'police', 'gendarmerie', 'fire_station', 'afad'] as const;
export type Kind = (typeof KINDS)[number];

/** Overpass filters per requested group (police also yields gendarmerie by name). */
export const QUERIES: Record<string, string[]> = {
  hospital: ['nwr["amenity"="hospital"]'],
  health_center: ['nwr["amenity"="clinic"]', 'nwr["healthcare"="centre"]'],
  pharmacy: ['nwr["amenity"="pharmacy"]'],
  police: ['nwr["amenity"="police"]'],
  fire_station: ['nwr["amenity"="fire_station"]'],
  afad: ['nwr["name"~"AFAD"]'],
};

export function overpassQuery(group: string): string {
  const parts = (QUERIES[group] ?? []).map((q) => `${q}(area.a);`).join('');
  return `[out:json][timeout:120];area["ISO3166-1"="TR"][admin_level=2]->.a;(${parts});out center tags;`;
}

const DEFAULT_NAME: Record<Kind, string> = {
  hospital: 'Hastane',
  health_center: 'Sağlık merkezi',
  pharmacy: 'Eczane',
  police: 'Polis',
  gendarmerie: 'Jandarma',
  fire_station: 'İtfaiye',
  afad: 'AFAD',
};

type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
export type Row = { kind: Kind; name: string; phone: string | null; lng: number; lat: number; osm_ref: string };

export function toRows(group: string, elements: Element[]): Row[] {
  const out: Row[] = [];
  for (const e of elements) {
    const lat = e.lat ?? e.center?.lat;
    const lng = e.lon ?? e.center?.lon;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;
    const tags = e.tags ?? {};
    const text = `${tags.name ?? ''} ${tags.operator ?? ''}`.toLocaleLowerCase('tr-TR');
    let kind = group as Kind;
    if (group === 'police' && (text.includes('jandarma') || tags.police === 'gendarmerie')) kind = 'gendarmerie';
    if (group === 'afad' && !/(^|[^a-zçğıöşü])afad([^a-zçğıöşü]|$)/.test(text)) continue;
    const name = (tags['name:tr'] ?? tags.name ?? DEFAULT_NAME[kind]).trim().slice(0, 120);
    const rawPhone = (tags.phone ?? tags['contact:phone'] ?? '').split(';')[0]?.trim() ?? '';
    const phone = /^[0-9+ ()-]{3,30}$/.test(rawPhone) ? rawPhone : null;
    out.push({ kind, name, phone, lng, lat, osm_ref: `${e.type}/${e.id}` });
  }
  return out;
}
