import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

/** Smallest change (degrees) and spacing (ms) between updates, so the map is not redrawn on every sensor tick. */
const MIN_STEP_DEG = 5;
const MIN_INTERVAL_MS = 150;

function angleDiff(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * Compass heading (degrees clockwise from north) while `active`, or null when unknown. Never asks for
 * permission itself: without the location permission the map simply shows no direction.
 */
export function useUserHeading(active: boolean): number | null {
  const [heading, setHeading] = useState<number | null>(null);
  useEffect(() => {
    if (!active) {
      setHeading(null);
      return;
    }
    let cancelled = false;
    let sub: { remove: () => void } | null = null;
    let last = 0;
    let lastValue: number | null = null;
    void (async () => {
      const perm = await Location.getForegroundPermissionsAsync();
      if (cancelled || !perm.granted) return;
      const s = await Location.watchHeadingAsync((h) => {
        const deg = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        if (!(deg >= 0)) {
          if (lastValue !== null) setHeading(null);
          lastValue = null;
          return;
        }
        const now = Date.now();
        if (lastValue !== null && (now - last < MIN_INTERVAL_MS || angleDiff(deg, lastValue) < MIN_STEP_DEG)) return;
        last = now;
        lastValue = deg;
        setHeading(Math.round(deg) % 360);
      });
      if (cancelled) s.remove();
      else sub = s;
    })().catch(() => undefined);
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [active]);
  return heading;
}
