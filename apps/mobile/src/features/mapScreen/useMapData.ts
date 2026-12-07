import { subcategoryBySlug } from '@gezgin/shared';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { topSeverity, useAreaAlerts } from '../alerts/api';
import { EMERGENCY_MIN_ZOOM, useEmergencyPoints } from '../emergencyPoints/api';
import type { MapDensityPoint, MapFriend, MapPlacePoint, UserLocation } from '../map/bridge';
import { usePlaceAmenitiesInView, usePlacesInView } from '../places/api';
import { DENSITY_MAX_ZOOM, filterDensity, usePlacesDensity } from '../places/density';
import { applyAmenityFilter, applyFilters, usePlaceFilters, withOpenPlace } from '../places/filterStore';
import type { Bbox } from '../places/geo';
import { avatarPublicUrl } from '../profile/api';
import { useSharedWithMe } from '../sharing/api';

const NO_DENSITY: MapDensityPoint[] = [];
const NO_PLACES: MapPlacePoint[] = [];
const subcategoryCategory = (slug: string) => subcategoryBySlug(slug)?.category;

/** Zoomed out → density (heat) layer; zoomed in → single places. */
export const isDenseZoom = (zoom: number) => zoom < DENSITY_MAX_ZOOM;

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
  ready: boolean;
  guest: boolean;
  selectedPlace: string | null;
  location: UserLocation | null;
  emergencyOn: boolean;
  /** Kinds to show; empty = all. */
  emergencyKinds?: readonly string[];
}) {
  const { bbox, zoom, ready, guest, selectedPlace, location, emergencyOn, emergencyKinds } = args;
  const { t: tr } = useTranslation();
  const dense = isDenseZoom(zoom);
  const { categories, subcategories, amenities } = usePlaceFilters();

  const places = usePlacesInView(dense ? null : bbox);
  const amenityData = usePlaceAmenitiesInView(dense ? null : bbox, amenities.length > 0 && !guest);
  const densityQuery = usePlacesDensity(bbox, zoom, dense && categories.length > 0);

  const densityPoints = useMemo(
    () => (dense ? filterDensity(densityQuery.data ?? [], categories, subcategories, subcategoryCategory) : NO_DENSITY),
    [dense, densityQuery.data, categories, subcategories],
  );
  const visiblePlaces = useMemo(
    () => buildVisiblePlaces({ dense, points: places.data ?? NO_PLACES, categories, subcategories, amenities, amenityData: amenityData.data, selectedPlace }),
    [dense, places.data, categories, subcategories, amenities, amenityData.data, selectedPlace],
  );

  const shared = useSharedWithMe();
  const friends = useMemo<MapFriend[]>(
    () =>
      (shared.data ?? []).flatMap((s) =>
        s.lng !== null && s.lat !== null ? [{ lng: s.lng, lat: s.lat, label: s.display_name, username: s.username, avatarUrl: avatarPublicUrl(s.avatar_path) }] : [],
      ),
    [shared.data],
  );

  const emergencyVisible = emergencyOn && zoom >= EMERGENCY_MIN_ZOOM;
  const emergencyQuery = useEmergencyPoints(bbox, emergencyVisible);
  const emergencyPoints = useMemo(
    () =>
      emergencyVisible
        ? (emergencyQuery.data ?? [])
            .filter((p) => !emergencyKinds || emergencyKinds.length === 0 || emergencyKinds.includes(p.kind))
            .map((p) => ({ ...p, letter: tr(`emergencyLayer.letter.${p.kind}`) }))
        : [],
    [emergencyVisible, emergencyQuery.data, emergencyKinds, tr],
  );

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
    emergencyPoints,
    emergencyTooFar: emergencyOn && zoom < EMERGENCY_MIN_ZOOM,
    emergencyError: emergencyOn && emergencyQuery.isError ? emergencyQuery.error : null,
    emergencyVisible,
    alertList,
    alertLevel: topSeverity(alertList),
  };
}
