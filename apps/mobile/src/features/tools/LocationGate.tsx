import { useTranslation } from 'react-i18next';
import { Button, Text } from '../../components/ui';
import { useWeatherPoints } from './useWeatherPoint';

/** Shows its children only with location permission; otherwise explains why and asks (never automatically). */
export function LocationGate({ children }: { children: React.ReactNode }) {
  const { t: tr } = useTranslation();
  const points = useWeatherPoints();
  if (points.meAvailable) return <>{children}</>;
  return (
    <>
      <Text tone="secondary">{tr('tools.locationWhy')}</Text>
      <Button label={tr('tools.locationAllow')} variant="secondary" onPress={() => void points.requestPermission()} />
    </>
  );
}
