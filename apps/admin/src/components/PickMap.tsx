import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef } from 'react';
import { t } from '../lib/i18n';

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
/** Türkiye overview when nothing is chosen yet. */
const TURKEY: [number, number] = [35.2, 39.0];

/** Map for choosing a point: click to place, drag the marker to adjust; flies to points set from outside. */
export function PickMap({ point, onPick }: { point: { lng: number; lat: number } | null; onPick: (p: { lng: number; lat: number }) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;

  useEffect(() => {
    if (!ref.current) return;
    const map = new maplibregl.Map({ container: ref.current, style: STYLE, center: TURKEY, zoom: 5, attributionControl: { compact: true } });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }));
    map.on('click', (e) => pickRef.current({ lng: e.lngLat.lng, lat: e.lngLat.lat }));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const lng = point?.lng;
  const lat = point?.lat;
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (lng === undefined || lat === undefined) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const m = new maplibregl.Marker({ color: '#B3261E', draggable: true }).setLngLat([lng, lat]).addTo(map);
      m.on('dragend', () => {
        const p = m.getLngLat();
        pickRef.current({ lng: p.lng, lat: p.lat });
      });
      markerRef.current = m;
    } else markerRef.current.setLngLat([lng, lat]);
    const bounds = map.getBounds();
    if (!bounds.contains([lng, lat]) || map.getZoom() < 12) map.flyTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 15) });
  }, [lng, lat]);

  return <div ref={ref} className="map map-tall" role="application" aria-label={t('web.addPlace.mapLabel')} />;
}
