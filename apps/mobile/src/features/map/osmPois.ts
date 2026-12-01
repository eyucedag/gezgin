/**
 * OpenStreetMap points of interest from the base map (OpenFreeMap / OpenMapTiles `poi` and `mountain_peak` layers),
 * shown with the map's own icons for the selected Gezgin categories. Gezgin's own places stay separate.
 * Class / subclass names follow the OpenMapTiles schema.
 */
export interface OsmPoiFilter {
  /** OpenMapTiles `poi.class` values to show */
  classes: string[];
  /** `poi.subclass` values to show regardless of class */
  subclasses: string[];
  /** `poi.subclass` values to hide even when their class is shown */
  excludeSubclasses: string[];
  /** show `mountain_peak` (peaks, volcanoes) */
  peaks: boolean;
}

const BY_CATEGORY: Record<string, Partial<OsmPoiFilter>> = {
  accommodation: { classes: ['campsite', 'lodging', 'shelter'] },
  travel_needs: { classes: ['drinking_water', 'toilets', 'laundry', 'waste_basket'] },
  nature: { classes: ['picnic_site'], subclasses: ['viewpoint'], peaks: true },
  culture: { classes: ['museum', 'castle', 'monument', 'art_gallery', 'attraction'], excludeSubclasses: ['viewpoint'] },
  // "work" (volunteering / farm work) has no OpenStreetMap equivalent.
};

export const EMPTY_OSM_FILTER: OsmPoiFilter = { classes: [], subclasses: [], excludeSubclasses: [], peaks: false };

export function osmFilterFor(categories: readonly string[]): OsmPoiFilter {
  const out: OsmPoiFilter = { classes: [], subclasses: [], excludeSubclasses: [], peaks: false };
  for (const c of categories) {
    const f = BY_CATEGORY[c];
    if (!f) continue;
    out.classes.push(...(f.classes ?? []));
    out.subclasses.push(...(f.subclasses ?? []));
    out.excludeSubclasses.push(...(f.excludeSubclasses ?? []));
    out.peaks ||= f.peaks === true;
  }
  // A subclass explicitly requested by one category wins over another category's exclusion.
  out.excludeSubclasses = out.excludeSubclasses.filter((s) => !out.subclasses.includes(s));
  return out;
}

export const isEmptyOsmFilter = (f: OsmPoiFilter) => f.classes.length === 0 && f.subclasses.length === 0 && !f.peaks;
