import { localeTag } from '../../lib/i18n';
import { useIsGuest } from '../auth/authStore';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { Mountain, Navigation2, Siren, Sunrise, Sunset, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { useMapCenter } from '../map/focusStore';
import { cardinalKey, currentEntry, forecastWarnings, useWeather } from './weather';
import { WeatherIcon } from './WeatherIcon';
import { nextSunEvent } from '../astro/SunMoon';
import { useNumberFormat } from './WeatherSummary';

export const INFO_STRIP_HEIGHT = 52;

/**
 * Live position + heading while the map is on screen. Never asks for permission itself (the map's
 * "my location" flow and the detail screens do, with an explanation first). Balanced accuracy to save battery.
 */
function useLiveSensors(active: boolean) {
  const [granted, setGranted] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number; alt: number | null } | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const subs: { remove: () => void }[] = [];
    void (async () => {
      const perm = await Location.getForegroundPermissionsAsync();
      if (cancelled) return;
      setGranted(perm.granted);
      if (!perm.granted) return;
      const p = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 20, timeInterval: 15_000 }, (l) =>
        setPos({ lat: l.coords.latitude, lng: l.coords.longitude, alt: l.coords.altitude }),
      );
      const h = await Location.watchHeadingAsync((v) => setHeading(v.trueHeading >= 0 ? v.trueHeading : v.magHeading));
      if (cancelled) {
        p.remove();
        h.remove();
      } else subs.push(p, h);
    })().catch(() => undefined);
    return () => {
      cancelled = true;
      subs.forEach((s) => s.remove());
    };
  }, [active]);
  return { granted, pos, heading };
}

function Segment({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: t.spacing.xxs, opacity: pressed ? 0.7 : 1 })}
    >
      {children}
    </Pressable>
  );
}

/** Weather · altitude · heading under the map; each part opens its detail screen. */
export function MapInfoStrip({ active }: { active: boolean }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const n0 = useNumberFormat(0);
  const { granted, pos, heading } = useLiveSensors(active);
  const center = useMapCenter((s) => s.center);
  // Weather for where I am; without location permission, for the area shown on the map.
  const point = pos ? { lat: pos.lat, lng: pos.lng } : center ? { lat: center[1], lng: center[0] } : null;
  // The weather service needs an account (guests see the rest of the strip).
  const guest = useIsGuest();
  const weather = useWeather(active && !guest ? point : null);
  const now = new Date();
  const cur = weather.data ? currentEntry(weather.data.series, now) : null;
  const warn = weather.data ? forecastWarnings(weather.data.series, now).length > 0 : false;
  const sym = cur ? (cur.symbol1h ?? cur.symbol6h) : null;
  const temp = cur?.temp != null ? `${n0.format(cur.temp)}°` : '—';
  const alt = pos?.alt != null ? tr('tools.meters', { value: n0.format(pos.alt) }) : '—';
  const dir = heading !== null ? `${tr(`tools.cardinal.${cardinalKey(heading)}`)} ${n0.format(heading)}°` : '—';
  const color = t.colors.textPrimary;
  // Next sunrise / sunset for the same point (computed on the phone, also for guests).
  const sun = point ? nextSunEvent(now, point.lat, point.lng) : null;
  const sunTime = sun ? new Intl.DateTimeFormat(localeTag(i18n.language), { hour: '2-digit', minute: '2-digit' }).format(sun.at) : '—';
  const SunIcon = sun?.kind === 'sunrise' ? Sunrise : Sunset;

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: INFO_STRIP_HEIGHT,
        flexDirection: 'row',
        alignItems: 'stretch',
        backgroundColor: t.colors.surface,
        borderTopWidth: 1,
        borderTopColor: t.colors.border,
      }}
    >
      <Segment
        label={tr('infoStrip.weatherA11y', { temp, warn: warn ? tr('infoStrip.hasWarnings') : '' })}
        onPress={() => router.push({ pathname: '/weather', params: { source: pos ? 'me' : 'map' } })}
      >
        <WeatherIcon code={sym} size={20} color={t.colors.primary} />
        <Text variant="bodyStrong">{temp}</Text>
        {warn ? <TriangleAlert size={16} color={t.colors.danger} /> : null}
      </Segment>
      <View style={{ width: 1, marginVertical: t.spacing.xs, backgroundColor: t.colors.border }} />
      <Segment label={tr('infoStrip.altitudeA11y', { value: alt })} onPress={() => router.push('/altitude')}>
        <Mountain size={18} color={color} />
        <Text variant="bodyStrong">{granted ? alt : tr('infoStrip.noLocation')}</Text>
      </Segment>
      <View style={{ width: 1, marginVertical: t.spacing.xs, backgroundColor: t.colors.border }} />
      {/* Emergency shortcut in the middle of the strip (owner request 2026-12-07). */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('emergency.open')}
        onPress={() => router.push('/emergency')}
        hitSlop={4}
        style={({ pressed }) => ({
          alignSelf: 'center',
          marginHorizontal: t.spacing.xs,
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: t.colors.danger,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Siren size={22} color={t.colors.onDanger} />
      </Pressable>
      <View style={{ width: 1, marginVertical: t.spacing.xs, backgroundColor: t.colors.border }} />
      <Segment label={tr('infoStrip.headingA11y', { value: dir })} onPress={() => router.push('/compass')}>
        <View style={{ transform: [{ rotate: `${heading ?? 0}deg` }] }}>
          <Navigation2 size={18} color={t.colors.danger} />
        </View>
        <Text variant="bodyStrong">{granted ? dir : tr('infoStrip.noLocation')}</Text>
      </Segment>
      <View style={{ width: 1, marginVertical: t.spacing.xs, backgroundColor: t.colors.border }} />
      <Segment
        label={tr('sunMoon.stripA11y', { event: tr(sun?.kind === 'sunrise' ? 'sunMoon.sunrise' : 'sunMoon.sunset'), time: sunTime })}
        onPress={() => router.push({ pathname: '/sun-moon', params: { source: pos ? 'me' : 'map' } })}
      >
        <SunIcon size={18} color={t.colors.warning} />
        <Text variant="bodyStrong">{sunTime}</Text>
      </Segment>
    </View>
  );
}
