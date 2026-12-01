/** Links handed to the OS: directions open the platform maps app, sharing uses a neutral OpenStreetMap link. */
export interface LatLng {
  lat: number;
  lng: number;
}

const coord = (n: number) => n.toFixed(6);

export function directionsUrl(os: string, { lat, lng }: LatLng): string {
  const dest = `${coord(lat)},${coord(lng)}`;
  if (os === 'ios') return `https://maps.apple.com/?daddr=${dest}&dirflg=d`;
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

export function shareUrl({ lat, lng }: LatLng): string {
  return `https://www.openstreetmap.org/?mlat=${coord(lat)}&mlon=${coord(lng)}#map=15/${coord(lat)}/${coord(lng)}`;
}

export function shareMessage(name: string, at: LatLng): string {
  return `${name}\n${shareUrl(at)}`;
}
