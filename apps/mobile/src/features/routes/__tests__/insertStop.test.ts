import { canMove, insertStop, stopRole, withEndpointDefaults } from '../draftStore';
import { stopCaption } from '../stopCaption';

describe('insertStop', () => {
  it('start goes first, end last, a stop just before the end', () => {
    expect(insertStop(['b'], 'a', 'start', false)).toEqual(['a', 'b']);
    expect(insertStop(['a'], 'z', 'end', false)).toEqual(['a', 'z']);
    expect(insertStop(['a', 'z'], 'm', 'stop', true)).toEqual(['a', 'm', 'z']);
    expect(insertStop(['a', 'm', 'z'], 'n', 'stop', true)).toEqual(['a', 'm', 'n', 'z']);
    expect(insertStop(['a'], 'm', 'stop', false)).toEqual(['a', 'm']);
  });
  it('before an end is chosen, stops follow the start in order', () => {
    expect(insertStop(['a', 'm'], 'n', 'stop', false)).toEqual(['a', 'm', 'n']);
    expect(insertStop(['a', 'm'], 'z', 'end', false)).toEqual(['a', 'm', 'z']);
  });
  it('keeps the end last when moving', () => {
    expect(canMove(1, 1, 3, true)).toBe(false);
    expect(canMove(2, -1, 3, true)).toBe(false);
    expect(canMove(1, 1, 3, false)).toBe(true);
    expect(canMove(1, -1, 3, true)).toBe(true);
    expect(canMove(0, -1, 3, false)).toBe(false);
  });
  it('without an end, the last point is a stop', () => {
    expect(stopRole(1, 2, false)).toBe('middle');
    expect(withEndpointDefaults([{ stopType: 'sight' as const }, { stopType: 'overnight' as const }], '2027-01-02', null, false)[1]).toEqual({ stopType: 'overnight' });
  });
});

describe('start and end points', () => {
  const s = (stopType: 'waypoint' | 'overnight' | 'supply' | 'sight', startsOn: string | null = null) => ({ stopType, startsOn, endsOn: startsOn });
  it('names the roles', () => {
    expect([0, 1, 2].map((i) => stopRole(i, 3))).toEqual(['start', 'middle', 'end']);
    expect(stopRole(0, 1)).toBe('start');
  });
  it('gives the endpoints no stop type and the route dates; stops between keep theirs', () => {
    const out = withEndpointDefaults([s('overnight', '2027-01-09'), s('supply', '2027-01-03'), s('sight')], '2027-01-02', '2027-01-05');
    expect(out[0]).toEqual({ stopType: 'waypoint', startsOn: '2027-01-02', endsOn: null });
    expect(out[1]).toEqual(s('supply', '2027-01-03'));
    expect(out[2]).toEqual({ stopType: 'waypoint', startsOn: '2027-01-05', endsOn: null });
  });
  it('labels endpoints as start/end on the route page', () => {
    const tr = (k: string) => k;
    expect(stopCaption('overnight', 0, 3, tr)).toBe('routes.start');
    expect(stopCaption('overnight', 1, 3, tr)).toBe('routes.stopTypes.overnight');
    expect(stopCaption('bogus', 1, 3, tr)).toBe('');
    expect(stopCaption('sight', 2, 3, tr)).toBe('routes.end');
  });
});
