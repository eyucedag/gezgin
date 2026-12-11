import { localeTag } from '../../lib/i18n';
import { Moon, Sunrise, Sunset } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text, cardShadow } from '../../components/ui';
import { useTheme } from '../../theme';
import { moonIllumination, moonPhaseName, nextFullMoon, sunTimes } from './astro';

function useFormats() {
  const { i18n } = useTranslation();
  const locale = localeTag(i18n.language);
  return {
    time: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }),
    day: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', weekday: 'short' }),
    percent: new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }),
  };
}

/** The moon disc with its lit part (waxing lit on the right, as seen from the northern hemisphere). */
export function MoonPhaseIcon({ phase, size = 40 }: { phase: number; size?: number }) {
  const t = useTheme();
  const r = size / 2 - 1;
  const c = size / 2;
  const p = ((phase % 1) + 1) % 1;
  const rx = r * Math.abs(Math.cos(2 * Math.PI * p));
  const waxing = p < 0.5;
  const crescent = p < 0.25 || p > 0.75;
  // Lit half on one side, then back along the terminator (an ellipse) bulging in or out.
  const half = waxing ? `M${c} ${c - r} A${r} ${r} 0 0 1 ${c} ${c + r}` : `M${c} ${c - r} A${r} ${r} 0 0 0 ${c} ${c + r}`;
  const sweep = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  const d = `${half} A${rx} ${r} 0 0 ${sweep} ${c} ${c - r} Z`;
  return (
    <Svg width={size} height={size} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={c} cy={c} r={r} fill={t.colors.surfaceMuted} stroke={t.colors.border} strokeWidth={1} />
      <Path d={d} fill={t.colors.warning} />
    </Svg>
  );
}

/** Next sunrise or sunset from now, for the map strip. */
export function nextSunEvent(now: Date, lat: number, lng: number): { kind: 'sunrise' | 'sunset'; at: Date } | null {
  const today = sunTimes(now, lat, lng);
  if (today.sunrise && now < today.sunrise) return { kind: 'sunrise', at: today.sunrise };
  if (today.sunset && now < today.sunset) return { kind: 'sunset', at: today.sunset };
  const tomorrow = sunTimes(new Date(now.valueOf() + 86_400_000), lat, lng);
  return tomorrow.sunrise ? { kind: 'sunrise', at: tomorrow.sunrise } : null;
}

/** One line for a route day: "Gün doğumu 07:12 · gün batımı 17:24". */
export function SunLine({ date, lat, lng }: { date: Date; lat: number; lng: number }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const f = useFormats();
  const s = sunTimes(date, lat, lng);
  if (!s.sunrise || !s.sunset) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs }}>
      <Sunset size={16} color={t.colors.textSecondary} />
      <Text variant="caption" tone="secondary">
        {tr('sunMoon.routeLine', { rise: f.time.format(s.sunrise), set: f.time.format(s.sunset) })}
      </Text>
    </View>
  );
}

/** Sun and moon card for the weather screen. */
export function SunMoonCard({ lat, lng, now = new Date() }: { lat: number; lng: number; now?: Date }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const f = useFormats();
  const s = sunTimes(now, lat, lng);
  const moon = moonIllumination(now);
  const phaseName = moonPhaseName(moon.phase);
  const full = nextFullMoon(now);
  const dash = '—';
  const dayLength =
    s.sunrise && s.sunset
      ? (() => {
          const min = Math.round((s.sunset.valueOf() - s.sunrise.valueOf()) / 60_000);
          return tr('sunMoon.duration', { h: Math.floor(min / 60), m: min % 60 });
        })()
      : dash;
  const row = (label: string, value: string) => (
    <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: t.spacing.md }}>
      <Text tone="secondary">{label}</Text>
      <Text variant="bodyStrong">{value}</Text>
    </View>
  );
  return (
    <View style={[{ gap: t.spacing.sm, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface }, cardShadow(t.scheme)]}>
      <Text variant="heading">{tr('sunMoon.title')}</Text>
      <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
        <View style={{ flex: 1, alignItems: 'center', gap: t.spacing.xxs }} accessible accessibilityLabel={`${tr('sunMoon.sunrise')} ${s.sunrise ? f.time.format(s.sunrise) : dash}`}>
          <Sunrise size={26} color={t.colors.warning} />
          <Text variant="caption" tone="secondary">{tr('sunMoon.sunrise')}</Text>
          <Text variant="title">{s.sunrise ? f.time.format(s.sunrise) : dash}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', gap: t.spacing.xxs }} accessible accessibilityLabel={`${tr('sunMoon.sunset')} ${s.sunset ? f.time.format(s.sunset) : dash}`}>
          <Sunset size={26} color={t.colors.accent} />
          <Text variant="caption" tone="secondary">{tr('sunMoon.sunset')}</Text>
          <Text variant="title">{s.sunset ? f.time.format(s.sunset) : dash}</Text>
        </View>
      </View>
      {row(tr('sunMoon.dayLength'), dayLength)}
      {row(tr('sunMoon.goldenHour'), s.goldenEveningStart && s.sunset ? `${f.time.format(s.goldenEveningStart)}–${f.time.format(s.sunset)}` : dash)}
      <View style={{ height: 1, backgroundColor: t.colors.border }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }} accessible accessibilityLabel={`${tr(`sunMoon.phases.${phaseName}`)}, ${f.percent.format(moon.fraction)}`}>
        <MoonPhaseIcon phase={moon.phase} size={44} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{tr(`sunMoon.phases.${phaseName}`)}</Text>
          <Text variant="caption" tone="secondary">{tr('sunMoon.lit', { value: f.percent.format(moon.fraction) })}</Text>
        </View>
        <Moon size={18} color={t.colors.textSecondary} />
      </View>
      {row(tr('sunMoon.nextFull'), f.day.format(full))}
      <Text variant="caption" tone="secondary">{tr('sunMoon.note')}</Text>
    </View>
  );
}
