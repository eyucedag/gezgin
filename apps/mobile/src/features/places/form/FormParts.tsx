import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from '../../../components/ui';
import { useTheme } from '../../../theme';

/** Labelled group of fields on the place form. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      {children}
    </View>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>{children}</View>;
}
