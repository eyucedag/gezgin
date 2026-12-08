import { PEAK_MAX_ACCURACY_M, nextPeak } from '../dailyPeak';

const at = (h: number, day = 8) => new Date(2026, 11, day, h).getTime();
const r = (altitude: number | null, h: number, accuracy: number | null = 5, day = 8) => ({ altitude, accuracy, at: at(h, day), lng: 30, lat: 40 });

describe('daily peak', () => {
  it('keeps the highest reading of the day', () => {
    let p = nextPeak(null, r(1200, 9));
    p = nextPeak(p, r(1850, 12));
    p = nextPeak(p, r(1500, 15));
    expect(p?.altitude).toBe(1850);
    expect(p?.day).toBe('2026-12-08');
  });
  it('ignores unsure or missing readings', () => {
    const p = nextPeak(null, r(900, 9));
    expect(nextPeak(p, r(3000, 10, PEAK_MAX_ACCURACY_M + 1))?.altitude).toBe(900);
    expect(nextPeak(p, r(null, 10))?.altitude).toBe(900);
    expect(nextPeak(p, r(3000, 10, null))?.altitude).toBe(900);
  });
  it('starts again on a new day', () => {
    const yesterday = nextPeak(null, r(2500, 12, 5, 7));
    expect(nextPeak(yesterday, r(300, 8))?.altitude).toBe(300);
    expect(nextPeak(yesterday, r(null, 8))).toBeNull();
  });
});
