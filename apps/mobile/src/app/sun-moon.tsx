import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen, Text } from '../components/ui';
import { SunMoonCard } from '../features/astro/SunMoon';
import { useWeatherPoints } from '../features/tools/useWeatherPoint';

/** Sunrise/sunset, golden hour and moon phase for my location (or the map centre). */
export default function SunMoonScreen() {
  const { t: tr } = useTranslation();
  const params = useLocalSearchParams<{ source?: string }>();
  const points = useWeatherPoints();
  const point = params.source === 'me' ? points.me : points.map;
  return <Screen>{point ? <SunMoonCard lat={point.lat} lng={point.lng} /> : <Text tone="secondary">{tr('weather.noPoint')}</Text>}</Screen>;
}
