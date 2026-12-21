import { Platform, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme';

/**
 * Info card under a sensor tool: how the phone's own system keeps the compass / pressure sensor accurate.
 * Separate wording for iPhone and Android (menu names differ). Nothing to press: the phone calibrates itself.
 */
export function SensorHelp({ kind, note }: { kind: 'compass' | 'altitude'; note?: string | null }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const key = `tools.sensorHelp.${kind}${Platform.OS === 'ios' ? 'Ios' : 'Android'}`;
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
      <Text tone="secondary">{tr(key)}</Text>
      {note ? <Text variant="caption" tone="secondary">{note}</Text> : null}
    </View>
  );
}
