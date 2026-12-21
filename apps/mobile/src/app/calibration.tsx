import { Compass, Gauge, Settings } from 'lucide-react-native';
import { Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Screen, SectionCard, Text } from '../components/ui';

/** How to calibrate the phone's compass and pressure (barometer) sensors; the OS does the calibration itself. */
export default function CalibrationScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <SectionCard dense icon={Compass} tint={1} title={t('tools.calibration.compassTitle')}>
        <Text>{t('tools.calibration.compassBody')}</Text>
        <Text tone="secondary">{t('tools.calibration.compassSteps')}</Text>
      </SectionCard>
      <SectionCard dense icon={Gauge} tint={2} title={t('tools.calibration.baroTitle')}>
        <Text>{t('tools.calibration.baroBody')}</Text>
      </SectionCard>
      <SectionCard dense icon={Settings} tint={3} title={t('tools.calibration.settingsTitle')}>
        <Text tone="secondary">{t('tools.calibration.settingsBody')}</Text>
        <Button label={t('tools.calibration.openSettings')} onPress={() => void Linking.openSettings()} />
      </SectionCard>
    </Screen>
  );
}
