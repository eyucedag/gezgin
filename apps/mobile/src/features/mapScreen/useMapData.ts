import { subcategoryBySlug } from '@gezgin/shared';
import { useMemo } from 'react';
import { topSeverity, useAreaAlerts } from '../alerts/api';
import type { MapDensityPoint, MapFriend, MapPlacePoint, UserLocation } from '../map/bridge';
import { usePlaceAmenitiesInView, usePlacesInView } from '../places/api';
import { DENSITY_MIN_SPAN_KM, filterDensity, usePlacesDensity } from '../places/density';
import { applyAmenityFilter, applyFilters, usePlaceFilters, withOpenPlace } from '../places/filterStore';
import type { Bbox } from '../places/geo';
import { avatarPublicUrl } from '../profile/api';
import { useSharedWithMe } from '../sharing/api';
import { useRouteLiveLocations } from '../routes/live';

const NO_DENSITY: MapDensityPoint[] = [];
const NO_PLACES: MapPlacePoint[] = [];
const subcategoryCategory = (slug: string) => subcategoryBySlug(slug)?.category;

/** Zoomed out (the screen spans 100 km or more) → density (heat) layer; closer → single places. */
export const isDenseSpan = (widthKm: number) => widthKm >= DENSITY_MIN_SPAN_KM;

/** Places drawn as markers: none while zoomed out; otherwise filtered, keeping the open place visible. */
export function buildVisiblePlaces(args: {
  dense: boolean;
  points: readonly MapPlacePoint[];
  categories: readonly string[];
  subcategories: readonly string[];
  amenities: readonly string[];
  amenityData: Map<string, string[]> | undefined;
  selectedPlace: string | null;
}): MapPlacePoint[] {
  if (args.dense) return NO_PLACES;
  const filtered = applyAmenityFilter(applyFilters(args.points, args.categories, args.subcategories, subcategoryCategory), args.amenities, args.amenityData);
  return withOpenPlace(filtered, args.points, args.selectedPlace);
}

/** "No place matches the filter" hint: only once the data for the current mode has loaded. */
export function isFilterEmpty(args: { ready: boolean; categoryCount: number; dense: boolean; densityLoaded: boolean; densityCount: number; placesLoaded: boolean; placeCount: number }) {
  if (!args.ready || args.categoryCount === 0) return false;
  return args.dense ? args.densityLoaded && args.densityCount === 0 : args.placesLoaded && args.placeCount === 0;
}

/** Everything the map tab draws or warns about, fetched for the visible area and the current filters. */
export function useMapData(args: {
  bbox: Bbox | null;
  zoom: number;
  /** width of the visible area in km */
  widthKm: number;
  ready: boolean;
  guest: boolean;
  selectedPlace: string | null;
  location: UserLocation | null;
}) {
  const { bbox, zoom, widthKm, ready, guest, selectedPlace, location } = args;
  const dense = isDenseSpan(widthKm);
  const { categories, subcategories, amenities } = usePlaceFilters();

  const places = usePlacesInView(dense ? null : bbox);
  const amenityData = usePlaceAmenitiesInView(dense ? null : bbox, amenities.length > 0 && !guest);
  const densityQuery = usePlacesDensity(bbox, zoom, dense);

  const densityPoints = useMemo(
    () => (dense ? filterDensity(densityQuery.data ?? [], categories, subcategories, subcategoryCategory) : NO_DENSITY),
    [dense, densityQuery.data, categories, subcategories],
  );
  const visiblePlaces = useMemo(
    () => buildVisiblePlaces({ dense, points: places.data ?? NO_PLACES, categories, subcategories, amenities, amenityData: amenityData.data, selectedPlace }),
    [dense, places.data, categories, subcategories, amenities, amenityData.data, selectedPlace],
  );

  const shared = useSharedWithMe();
  const routeLive = useRouteLiveLocations();
  const friends = useMemo<MapFriend[]>(() => {
    // People on my route journey first (exact position); a location share from the same person is not drawn twice.
    const onRoute: MapFriend[] = (routeLive.data ?? []).map((s) => ({ lng: s.lng, lat: s.lat, label: s.display_name, username: s.username, avatarUrl: avatarPublicUrl(s.avatar_path) }));
    const seen = new Set(onRoute.map((f) => f.username));
    const others = (shared.data ?? []).flatMap((s) =>
      s.lng !== null && s.lat !== null && !seen.has(s.username) ? [{ lng: s.lng, lat: s.lat, label: s.display_name, username: s.username, avatarUrl: avatarPublicUrl(s.avatar_path) }] : [],
    );
    return [...onRoute, ...others];
  }, [shared.data, routeLive.data]);

  const areaAlerts = useAreaAlerts(location, bbox);
  const alertList = areaAlerts.data ?? [];

  return {
    dense,
    categories,
    visiblePlaces,
    densityPoints,
    placesError: places.isError ? places.error : null,
    filterEmpty: isFilterEmpty({
      ready,
      categoryCount: categories.length,
      dense,
      densityLoaded: densityQuery.isSuccess,
      densityCount: densityPoints.length,
      placesLoaded: places.isSuccess,
      placeCount: visiblePlaces.length,
    }),
    friends,
    alertList,
    alertLevel: topSeverity(alertList),
  };
}
