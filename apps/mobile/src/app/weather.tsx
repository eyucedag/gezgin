import { localeTag } from '../lib/i18n';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowUp, Eye } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { Screen, Text, cardShadow } from '../components/ui';
import { useWeatherPoints } from '../features/tools/useWeatherPoint';
import { dailySummaries, nextHours, symbolBase, useWeather } from '../features/tools/weather';
import { WeatherIcon } from '../features/tools/WeatherIcon';
import { WeatherAttribution, WeatherNow, useNumberFormat, useVisibilityFormat } from '../features/tools/WeatherSummary';
import { useTheme } from '../theme';

/** Live weather: refreshed every 15 minutes while open. */
export default function Weather() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const params = useLocalSearchParams<{ source?: string }>();
  const points = useWeatherPoints();
  const point = params.source === 'me' ? points.me : points.map;
  const weather = useWeather(point);
  const n0 = useNumberFormat(0);
  const n1 = useNumberFormat(1);
  const formatVisibility = useVisibilityFormat();
  const locale = localeTag(i18n.language);
  const hour = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'short' });
  const now = new Date();
  const hours = weather.data ? nextHours(weather.data.series, now, 24) : [];
  const days = weather.data ? dailySummaries(weather.data.series, 7) : [];

  return (
    <Screen>
      <Text tone="secondary">{params.source === 'me' ? tr('weather.sourceMe') : tr('weather.sourceMap')}</Text>
      {point ? <WeatherNow data={weather.data} isPending={weather.isPending} error={weather.error} /> : <Text tone="secondary">{tr('weather.noPoint')}</Text>}

      {hours.length > 0 ? (
        <View style={{ gap: t.spacing.xs }}>
          <Text variant="heading">{tr('weather.hourly')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.spacing.xs }}>
            {hours.map((h) => (
              <View
                key={h.time}
                accessible
                accessibilityLabel={`${hour.format(new Date(h.time))}, ${h.temp !== null ? n0.format(h.temp) : '—'}°, ${tr(`weather.symbols.${symbolBase(h.symbol1h) ?? 'unknown'}`, { defaultValue: '' })}`}
                style={{ width: 72, alignItems: 'center', gap: t.spacing.xxs, paddingVertical: t.spacing.xs, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}
              >
                <Text variant="caption" tone="secondary">
                  {hour.format(new Date(h.time))}
                </Text>
                <WeatherIcon code={h.symbol1h} size={22} color={t.colors.primary} />
                <Text variant="bodyStrong">{h.temp !== null ? `${n0.format(h.temp)}°` : '—'}</Text>
                {h.wind !== null ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                    {h.windDir !== null ? (
                      <ArrowUp size={12} color={t.colors.textSecondary} style={{ transform: [{ rotate: `${(h.windDir + 180) % 360}deg` }] }} />
                    ) : null}
                    <Text variant="caption" tone="secondary">
                      {tr('weather.windShort', { value: n0.format(h.wind * 3.6) })}
                    </Text>
                  </View>
                ) : null}
                {h.visibility != null ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                    <Eye size={12} color={t.colors.textSecondary} />
                    <Text variant="caption" tone="secondary">
                      {formatVisibility(h.visibility)}
                    </Text>
                  </View>
                ) : null}
                {h.precip1h ? (
                  <Text variant="caption" tone="secondary">
                    {n1.format(h.precip1h)} mm
                  </Text>
                ) : null}
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {days.length > 0 ? (
        <View style={{ gap: t.spacing.xs }}>
          <Text variant="heading">{tr('weather.daily')}</Text>
          {days.map((d) => {
            const [y, m, day] = d.day.split('-').map(Number);
            const date = new Date(y ?? 0, (m ?? 1) - 1, day ?? 1, 12);
            return (
              <View key={d.day} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, paddingVertical: t.spacing.xxs }}>
                <WeatherIcon code={d.symbol} size={22} color={t.colors.primary} />
                <Text style={{ flex: 1 }}>{weekday.format(date)}</Text>
                <Text tone="secondary">
                  {[d.precip > 0 ? `${n1.format(d.precip)} mm` : null, d.maxWind > 0 ? tr('weather.windShort', { value: n0.format(d.maxWind * 3.6) }) : null].filter(Boolean).join(' · ')}
                </Text>
                <Text variant="bodyStrong">
                  {n0.format(d.min)}° / {n0.format(d.max)}°
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      <WeatherAttribution data={weather.data} />
    </Screen>
  );
}
