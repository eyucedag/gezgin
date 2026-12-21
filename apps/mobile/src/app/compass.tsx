import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Screen } from '../components/ui';
import { CalibrationPanel } from '../features/tools/CalibrationPanel';
import { LocationGate } from '../features/tools/LocationGate';
import { Compass } from '../features/tools/SensorCards';

export default function CompassScreen() {
  const { t } = useTranslation();
  const [help, setHelp] = useState(false);
  return (
    <Screen>
      <LocationGate>
        <Compass />
        <Button label={t('tools.calibration.action')} variant="secondary" onPress={() => setHelp((v) => !v)} />
        {help ? <CalibrationPanel kind="compass" /> : null}
      </LocationGate>
    </Screen>
  );
}
