import { parsePhoton } from '../photon';

const f = (props: Record<string, unknown>, coords: [number, number]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: coords }, properties: props });

describe('parsePhoton', () => {
  it('keeps Turkish results with area text and a zoom by type', () => {
    const hits = parsePhoton({
      features: [
        f({ osm_id: 1, osm_type: 'R', name: 'Kaş', type: 'city', county: 'Kaş', state: 'Antalya', countrycode: 'TR' }, [29.64, 36.2]),
        f({ osm_id: 2, osm_type: 'N', name: 'Kaş Kamping', type: 'house', osm_value: 'camp_site', city: 'Kaş', state: 'Antalya', countrycode: 'TR' }, [29.63, 36.2]),
        f({ osm_id: 3, osm_type: 'N', name: 'Kos', countrycode: 'GR' }, [27.1, 36.9]),
        f({ osm_id: 2, osm_type: 'N', name: 'Kaş Kamping', countrycode: 'TR' }, [29.63, 36.2]),
        { bad: true },
      ],
    });
    expect(hits.map((h) => h.name)).toEqual(['Kaş', 'Kaş Kamping']);
    expect(hits[0]).toMatchObject({ area: 'Antalya', zoom: 11 });
    expect(hits[1]).toMatchObject({ area: 'Kaş, Antalya', zoom: 15, kind: 'camp_site' });
  });
  it('returns nothing for unexpected bodies', () => {
    expect(parsePhoton(null)).toEqual([]);
    expect(parsePhoton({ features: 'x' })).toEqual([]);
  });
});
