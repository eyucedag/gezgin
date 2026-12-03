import { categoryColors } from '@gezgin/design-tokens';
import { subcategoryBySlug } from '@gezgin/shared';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef } from 'react';
import { t } from '../lib/i18n';

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';

/** Small map centred on a point; base-map POIs hidden like in the app. */
export function MiniMap({ lng, lat, subcategory }: { lng: number; lat: number; subcategory: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const map = new maplibregl.Map({ container: ref.current, style: STYLE, center: [lng, lat], zoom: 15, attributionControl: { compact: true } });
    map.on('style.load', () => {
      for (const l of map.getStyle().layers ?? []) {
        if ('source-layer' in l && l['source-layer'] === 'poi') map.setLayoutProperty(l.id, 'visibility', 'none');
      }
    });
    const cat = subcategoryBySlug(subcategory)?.category ?? '';
    const color = (categoryColors as Record<string, { base: string }>)[cat]?.base ?? '#5B6662';
    new maplibregl.Marker({ color }).setLngLat([lng, lat]).addTo(map);
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }));
    return () => map.remove();
  }, [lng, lat, subcategory]);
  return <div ref={ref} className="map" role="img" aria-label={t('web.fields.map')} />;
}
