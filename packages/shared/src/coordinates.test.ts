import { describe, expect, it } from 'vitest';
import { googleMapsPlaceName, isShortMapsLink, parsePointInput } from './coordinates';

describe('parsePointInput', () => {
  it('reads decimal pairs', () => {
    expect(parsePointInput('36.2018, 29.6377')).toEqual({ lat: 36.2018, lng: 29.6377 });
    expect(parsePointInput('36,2018 29,6377')).toEqual({ lat: 36.2018, lng: 29.6377 });
    expect(parsePointInput('39.92;32.85')).toEqual({ lat: 39.92, lng: 32.85 });
  });
  it('reads DMS in English and Turkish letters', () => {
    const p = parsePointInput(`36°12'06.5"N 29°38'15.7"E`);
    expect(p?.lat).toBeCloseTo(36.2018, 3);
    expect(p?.lng).toBeCloseTo(29.6377, 3);
    expect(parsePointInput(`39°55'K 32°51'D`)?.lat).toBeCloseTo(39.9167, 3);
  });
  it('reads Google Maps links, preferring the place pin over the camera', () => {
    const url =
      'https://www.google.com/maps/place/Ka%C5%9F+Kamping/@36.1990,29.6300,15z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d36.2018!4d29.6377';
    expect(parsePointInput(url)).toEqual({ lat: 36.2018, lng: 29.6377 });
    expect(googleMapsPlaceName(url)).toBe('Kaş Kamping');
    expect(parsePointInput('https://www.google.com/maps/@39.9208,32.8541,12z')).toEqual({ lat: 39.9208, lng: 32.8541 });
    expect(parsePointInput('https://maps.google.com/?q=39.9208,32.8541')).toEqual({ lat: 39.9208, lng: 32.8541 });
    expect(parsePointInput('https://www.google.com/maps/search/?api=1&query=36.2,29.6')).toEqual({ lat: 36.2, lng: 29.6 });
  });
  it('rejects junk and out-of-range values', () => {
    expect(parsePointInput('Kaş')).toBeNull();
    expect(parsePointInput('95, 30')).toBeNull();
    expect(parsePointInput('https://example.com/@36.2,29.6')).toBeNull();
    expect(parsePointInput('0, 0')).toBeNull();
  });
  it('detects short share links', () => {
    expect(isShortMapsLink('https://maps.app.goo.gl/AbC123')).toBe(true);
    expect(isShortMapsLink('https://www.google.com/maps/@1,2,3z')).toBe(false);
  });
});
