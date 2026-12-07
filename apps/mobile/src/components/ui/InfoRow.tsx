import { Info } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from './Text';

/** A row with a round "i" button beside it; the explanation shows only after tapping (owner request 2026-12-07). */
export function InfoRow({ info, children }: { info: string; children: ReactNode }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs }}>
        <View style={{ flexShrink: 1 }}>{children}</View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr(open ? 'common.infoHide' : 'common.infoShow')}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((o) => !o)}
          hitSlop={10}
        >
          <Info size={18} color={open ? t.colors.primary : t.colors.textSecondary} />
        </Pressable>
      </View>
      {open ? (
        <Text variant="caption" tone="secondary">
          {info}
        </Text>
      ) : null}
    </View>
  );
}
