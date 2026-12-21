import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Screen } from '../components/ui';
import { LocationGate } from '../features/tools/LocationGate';
import { AltitudeAndPressure } from '../features/tools/SensorCards';
import { useWeatherPoints } from '../features/tools/useWeatherPoint';
import { currentEntry, useWeather } from '../features/tools/weather';
import { WeatherAttribution } from '../features/tools/WeatherSummary';

/** Altitude (GPS + barometric) and air pressure; the forecast's sea-level pressure calibrates the barometer. */
export default function AltitudeScreen() {
  const { t } = useTranslation();
  const points = useWeatherPoints();
  const weather = useWeather(points.me);
  const seaLevel = weather.data ? (currentEntry(weather.data.series, new Date())?.pressure ?? null) : null;
  return (
    <Screen>
      <LocationGate>
        <AltitudeAndPressure seaLevelHpa={seaLevel} />
        {seaLevel ? <WeatherAttribution data={weather.data} /> : null}
        <Button label={t('tools.calibration.link')} variant="secondary" onPress={() => router.push('/calibration')} />
      </LocationGate>
    </Screen>
  );
}
