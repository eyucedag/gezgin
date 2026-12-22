import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { DEFAULT_CAMERA, LOCATE_ZOOM } from '../map/config';
import { useMapCenter, useMapFocus, type MapFocus } from '../map/focusStore';
import type { MapViewHandle } from '../map/MapView';
import { bboxWidthKm, quantizeBbox, type Bbox } from '../places/geo';

export interface CameraEvent {
  center: [number, number];
  zoom: number;
  bearing: number;
  bounds: Bbox;
}

/** Rounds zoom to half steps, snaps a near-north bearing to 0, and keeps the old bbox object if the quantized area is unchanged. */
export function normalizeCamera(c: CameraEvent, prevBbox: Bbox | null): { zoom: number; bearing: number; bbox: Bbox; widthKm: number } {
  const next = quantizeBbox(c.bounds, c.zoom);
  return {
    zoom: Math.round(c.zoom * 2) / 2,
    widthKm: Math.round(bboxWidthKm(c.bounds)),
    bearing: Math.abs(c.bearing) < 0.5 ? 0 : c.bearing,
    bbox: prevBbox && prevBbox.every((v, i) => v === next[i]) ? prevBbox : next,
  };
}

type Loc = { lng: number; lat: number } | null;

/**
 * Camera of the map tab: visible area, zoom, rotation, the centre (for "add here" / pickers),
 * focus requests from other screens and the one-time jump to my location on first load.
 */
export function useMapCamera(args: {
  mapRef: RefObject<MapViewHandle | null>;
  /** tab on screen and map ready: focus requests are applied only then (a background WebView may drop commands) */
  active: boolean;
  onFocus: (f: MapFocus) => void;
  autoLocate: () => Promise<Loc>;
}) {
  const { mapRef, active, autoLocate } = args;
  const [bbox, setBbox] = useState<Bbox | null>(null);
  const [zoom, setZoom] = useState(0);
  const [widthKm, setWidthKm] = useState(Infinity);
  const [bearing, setBearing] = useState(0);
  const center = useRef<[number, number]>(DEFAULT_CAMERA.center);
  const onFocusRef = useRef(args.onFocus);
  useEffect(() => {
    onFocusRef.current = args.onFocus;
  });

  const bboxRef = useRef<Bbox | null>(null);
  const onCameraChange = useCallback((c: CameraEvent) => {
    center.current = c.center;
    useMapCenter.getState().setCenter(c.center);
    const n = normalizeCamera(c, bboxRef.current);
    bboxRef.current = n.bbox;
    setBbox(n.bbox);
    setZoom(n.zoom);
    setWidthKm(n.widthKm);
    setBearing(n.bearing);
  }, []);

  const flyToLocation = useCallback(
    (loc: Loc) => {
      if (loc) mapRef.current?.flyTo([loc.lng, loc.lat], LOCATE_ZOOM);
    },
    [mapRef],
  );

  // Focus requests from search, saved lists and admin screens.
  const pendingFocus = useMapFocus((s) => s.pending);
  useEffect(() => {
    if (!active || !pendingFocus) return;
    // Short delay so the tab / modal transition has finished and the WebView is attached again.
    const timer = setTimeout(() => {
      const f = useMapFocus.getState().take();
      if (!f) return;
      mapRef.current?.flyTo(f.center, f.zoom);
      onFocusRef.current(f);
    }, 300);
    return () => clearTimeout(timer);
  }, [active, pendingFocus, mapRef]);

  // First map load: go to my location (once per mount; a pending focus takes priority).
  const autoLocated = useRef(false);
  const onMapReady = useCallback(() => {
    if (autoLocated.current) return;
    autoLocated.current = true;
    void autoLocate().then((loc) => {
      if (!useMapFocus.getState().pending) flyToLocation(loc);
    });
  }, [autoLocate, flyToLocation]);

  return { bbox, zoom, widthKm, bearing, center, onCameraChange, flyToLocation, onMapReady };
}
