import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, Chip, Screen, Text } from '../components/ui';
import { AltitudeAndPressure, Compass } from '../features/tools/SensorCards';
import { SosLight } from '../features/tools/SosLight';
import { useWeatherPoints, type WeatherSource } from '../features/tools/useWeatherPoint';
import { currentEntry, useWeather } from '../features/tools/weather';
import { WeatherAttribution, WeatherNow } from '../features/tools/WeatherSummary';
import { useTheme } from '../theme';

function Card({ title, children, onPress }: { title: string; children: React.ReactNode; onPress?: () => void }) {
  const t = useTheme();
  return (
    <View style={{ padding: t.spacing.md, gap: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border }}>
      <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : 'header'} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text variant="heading" style={{ flex: 1 }}>
          {title}
        </Text>
        {onPress ? <ChevronRight size={20} color={t.colors.textSecondary} /> : null}
      </Pressable>
      {children}
    </View>
  );
}

/** Outdoor tools: weather (+ forecast warnings), altitude / pressure, compass, flashlight and SOS. */
export default function Tools() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [source, setSource] = useState<WeatherSource>('me');
  const points = useWeatherPoints();
  const meAvailable = points.meAvailable;
  // Without location permission the weather is for the area shown on the map.
  const effectiveSource: WeatherSource = source === 'me' && !meAvailable ? 'map' : source;
  const at = effectiveSource === 'me' ? points.me : points.map;
  const weather = useWeather(at);
  const seaLevel = weather.data ? (currentEntry(weather.data.series, new Date())?.pressure ?? null) : null;

  return (
    <Screen>
      <Card title={tr('weather.title')} onPress={() => router.push({ pathname: '/weather', params: { source: effectiveSource } })}>
        <View style={{ flexDirection: 'row', gap: t.spacing.xs, flexWrap: 'wrap' }}>
          {meAvailable ? <Chip label={tr('weather.sourceMe')} selected={effectiveSource === 'me'} onToggle={() => setSource('me')} /> : null}
          <Chip label={tr('weather.sourceMap')} selected={effectiveSource === 'map'} onToggle={() => setSource('map')} />
        </View>
        {at ? (
          <WeatherNow data={weather.data} isPending={weather.isPending} error={weather.error} />
        ) : (
          <Text tone="secondary">{tr('weather.noPoint')}</Text>
        )}
        <WeatherAttribution data={weather.data} />
      </Card>

      {!meAvailable ? (
        <Card title={tr('tools.locationTitle')}>
          <Text tone="secondary">{tr('tools.locationWhy')}</Text>
          <Button label={tr('tools.locationAllow')} variant="secondary" onPress={() => void points.requestPermission()} />
        </Card>
      ) : null}

      <Card title={tr('tools.altitudeTitle')}>
        {meAvailable ? <AltitudeAndPressure seaLevelHpa={seaLevel} /> : <Text tone="secondary">{tr('tools.needLocation')}</Text>}
      </Card>

      <Card title={tr('tools.compassTitle')}>
        {meAvailable ? <Compass /> : <Text tone="secondary">{tr('tools.needLocation')}</Text>}
      </Card>

      <Card title={tr('tools.sosTitle')}>
        <SosLight />
      </Card>
    </Screen>
  );
}
