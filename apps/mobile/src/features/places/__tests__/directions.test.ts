import { directionsUrl, shareMessage } from '../directions';

describe('directions & share links', () => {
  const at = { lat: 36.5, lng: 30.123456789 };
  it('uses Apple Maps on iOS and Google Maps elsewhere', () => {
    expect(directionsUrl('ios', at)).toBe('https://maps.apple.com/?daddr=36.500000,30.123457&dirflg=d');
    expect(directionsUrl('android', at)).toBe('https://www.google.com/maps/dir/?api=1&destination=36.500000,30.123457');
  });
  it('shares the name with an OpenStreetMap link', () => {
    expect(shareMessage('Çeşme', at)).toBe(
      'Çeşme\nhttps://www.openstreetmap.org/?mlat=36.500000&mlon=30.123457#map=15/36.500000/30.123457',
    );
  });
});
