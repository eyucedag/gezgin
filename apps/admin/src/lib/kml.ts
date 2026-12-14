const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A one-placemark KML file; Google Earth Pro (desktop) opens .kml files. KML coordinate order is lng,lat. */
export function placemarkKml(name: string, lat: number, lng: number): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Placemark><name>${esc(name)}</name><Point><coordinates>${lng},${lat},0</coordinates></Point></Placemark></kml>\n`;
}

/** Downloads the placemark as a .kml file so the OS opens it with Google Earth Pro. */
export function downloadPlacemark(name: string, lat: number, lng: number): void {
  const url = URL.createObjectURL(new Blob([placemarkKml(name, lat, lng)], { type: 'application/vnd.google-earth.kml+xml' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60) || 'yer'}.kml`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
