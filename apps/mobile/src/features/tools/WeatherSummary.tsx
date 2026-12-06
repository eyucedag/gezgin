import { TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { InlineMessage, Text, cardShadow } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { currentEntry, forecastWarnings, symbolBase, visibilityParts, windCompass, type Forecast } from './weather';
import { WeatherIcon } from './WeatherIcon';

export const useNumberFormat = (digits = 0) => {
  const { i18n } = useTranslation();
  return new Intl.NumberFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { maximumFractionDigits: digits });
};

/** Current conditions + forecast-based warnings (clearly marked as not official). */
/** Formats visibility in metres for display ("800 m", "4,5 km", "24 km"). */
export const useVisibilityFormat = () => {
  const { t: tr } = useTranslation();
  const n0 = useNumberFormat(0);
  const n1 = useNumberFormat(1);
  return (m: number) => {
    const p = visibilityParts(m);
    return tr(p.unit === 'm' ? 'weather.metres' : 'weather.km', { value: (p.digits ? n1 : n0).format(p.value) });
  };
};

export function WeatherNow({ data, isPending, error }: { data: Forecast | undefined; isPending: boolean; error: unknown }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const n0 = useNumberFormat(0);
  const formatVisibility = useVisibilityFormat();
  if (isPending) return <ActivityIndicator color={t.colors.primary} style={{ alignSelf: 'flex-start' }} />;
  if (error || !data) return <InlineMessage tone="danger" text={tr(error ? errorKey(error) : 'errors.generic')} />;
  const now = new Date();
  const cur = currentEntry(data.series, now);
  const warnings = forecastWarnings(data.series, now);
  const time = new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { timeStyle: 'short' });
  if (!cur) return <InlineMessage tone="secondary" text={tr('weather.noData')} />;
  const sym = cur.symbol1h ?? cur.symbol6h;
  return (
    <View style={{ gap: t.spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
        <WeatherIcon code={sym} size={40} color={t.colors.primary} />
        <View style={{ flex: 1 }}>
          <Text variant="title">{cur.temp !== null ? `${n0.format(cur.temp)}°` : '—'}</Text>
          <Text tone="secondary">{tr(`weather.symbols.${symbolBase(sym) ?? 'unknown'}`, { defaultValue: tr('weather.symbols.unknown') })}</Text>
        </View>
      </View>
      <Text tone="secondary">
        {tr('weather.details', {
          wind: cur.wind !== null ? n0.format(cur.wind * 3.6) : '—',
          dir: cur.windDir !== null ? tr(`weather.dirs.${windCompass(cur.windDir)}`) : '',
          humidity: cur.humidity !== null ? n0.format(cur.humidity) : '—',
          pressure: cur.pressure !== null ? n0.format(cur.pressure) : '—',
        })}
      </Text>
      {cur.visibility != null ? <Text tone="secondary">{tr('weather.visibility', { value: formatVisibility(cur.visibility) })}</Text> : null}
      {warnings.length > 0 ? (
        <View style={{ gap: t.spacing.xxs, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}>
          {warnings.map((w) => (
            <View key={w.kind} style={{ flexDirection: 'row', gap: t.spacing.xs, alignItems: 'center' }}>
              <TriangleAlert size={18} color={t.colors.danger} />
              <Text style={{ flex: 1 }}>
                {tr(`weather.warnings.${w.kind}`, { value: w.value !== null ? n0.format(w.kind === 'storm' || w.kind === 'strongWind' ? w.value * 3.6 : w.value) : '', time: time.format(new Date(w.at)) })}
              </Text>
            </View>
          ))}
          <Text variant="caption" tone="secondary">
            {tr('weather.warningsNote')}
          </Text>
        </View>
      ) : (
        <Text variant="caption" tone="secondary">
          {tr('weather.noWarnings')}
        </Text>
      )}
    </View>
  );
}

/** Data source and freshness (MET Norway terms: attribution + show when data was retrieved). */
export function WeatherAttribution({ data }: { data: Forecast | undefined }) {
  const { t: tr, i18n } = useTranslation();
  const fmt = new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { dateStyle: 'short', timeStyle: 'short' });
  return (
    <Text variant="caption" tone="secondary">
      {tr('weather.attribution')}
      {data ? ` ${tr('weather.fetched', { time: fmt.format(new Date(data.fetchedAt)) })}` : ''}
    </Text>
  );
}
