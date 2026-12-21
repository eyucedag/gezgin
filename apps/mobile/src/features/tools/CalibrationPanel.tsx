import { Linking, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Text } from '../../components/ui';
import { useTheme } from '../../theme';

/**
 * Inline help under a sensor tool's "Calibrate" button. The phone's system calibrates its compass and pressure
 * sensor itself; this shows how to help it and opens the phone settings (location permission, precise location).
 */
export function CalibrationPanel({ kind, note }: { kind: 'compass' | 'altitude'; note?: string | null }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <View
      style={{
        gap: t.spacing.sm,
        padding: t.spacing.md,
        borderRadius: t.radius.card,
        backgroundColor: t.colors.surfaceRaised,
        borderWidth: 1,
        borderColor: t.colors.border,
      }}
    >
      {kind === 'compass' ? (
        <>
          <Text>{tr('tools.calibration.compassBody')}</Text>
          <Text tone="secondary">{tr('tools.calibration.compassSteps')}</Text>
        </>
      ) : (
        <>
          <Text>{tr('tools.calibration.baroBody')}</Text>
          {note ? <Text tone="secondary">{note}</Text> : null}
        </>
      )}
      <Text variant="caption" tone="secondary">
        {tr('tools.calibration.settingsBody')}
      </Text>
      <Button label={tr('tools.calibration.openSettings')} variant="secondary" onPress={() => void Linking.openSettings()} />
    </View>
  );
}
