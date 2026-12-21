import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Screen } from '../components/ui';
import { CalibrationPanel } from '../features/tools/CalibrationPanel';
import { LocationGate } from '../features/tools/LocationGate';
import { AltitudeAndPressure } from '../features/tools/SensorCards';
import { useWeatherPoints } from '../features/tools/useWeatherPoint';
import { currentEntry, useWeather } from '../features/tools/weather';
import { WeatherAttribution } from '../features/tools/WeatherSummary';

/** Altitude (GPS + barometric) and air pressure; the forecast's sea-level pressure calibrates the barometer. */
export default function AltitudeScreen() {
  const { t } = useTranslation();
  const [help, setHelp] = useState(false);
  const points = useWeatherPoints();
  const weather = useWeather(points.me);
  const seaLevel = weather.data ? (currentEntry(weather.data.series, new Date())?.pressure ?? null) : null;
  return (
    <Screen>
      <LocationGate>
        <AltitudeAndPressure seaLevelHpa={seaLevel} />
        {seaLevel ? <WeatherAttribution data={weather.data} /> : null}
        {/* The pressure sensor itself cannot be adjusted: calibrating re-reads the forecast's sea-level pressure. */}
        <Button
          label={t('tools.calibration.action')}
          variant="secondary"
          onPress={() => {
            setHelp(true);
            void weather.refetch();
          }}
        />
        {help ? <CalibrationPanel kind="altitude" note={t(seaLevel ? 'tools.baroCalibrated' : 'tools.baroUncalibrated')} /> : null}
      </LocationGate>
    </Screen>
  );
}
