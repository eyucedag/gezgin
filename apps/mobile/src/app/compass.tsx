import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Screen } from '../components/ui';
import { LocationGate } from '../features/tools/LocationGate';
import { Compass } from '../features/tools/SensorCards';

export default function CompassScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <LocationGate>
        <Compass />
        <Button label={t('tools.calibration.link')} variant="secondary" onPress={() => router.push('/calibration')} />
      </LocationGate>
    </Screen>
  );
}
