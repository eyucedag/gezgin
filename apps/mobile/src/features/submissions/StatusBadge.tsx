import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme';
import type { SubmissionStatus } from './api';

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const color =
    status === 'approved'
      ? t.colors.success
      : status === 'rejected'
        ? t.colors.danger
        : status === 'changes_requested'
          ? t.colors.warning
          : t.colors.textSecondary;
  return (
    <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: color, borderRadius: t.radius.chip, paddingHorizontal: t.spacing.sm, paddingVertical: 2 }}>
      <Text variant="label" style={{ color }}>
        {tr(`submissions.status.${status}`)}
      </Text>
    </View>
  );
}
