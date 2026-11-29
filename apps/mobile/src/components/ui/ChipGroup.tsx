import { View } from 'react-native';
import { useTheme } from '../../theme';
import { Chip } from './Chip';
import { Text } from './Text';

export interface ChipGroupProps<T extends string> {
  label: string;
  options: readonly T[];
  value: readonly T[];
  onChange: (next: T[]) => void;
  getLabel: (option: T) => string;
  error?: string | undefined;
  max?: number;
}

export function ChipGroup<T extends string>({ label, options, value, onChange, getLabel, error, max }: ChipGroupProps<T>) {
  const t = useTheme();
  const toggle = (o: T) => {
    if (value.includes(o)) onChange(value.filter((v) => v !== o));
    else if (max === undefined || value.length < max) onChange([...value, o]);
  };
  return (
    <View accessibilityRole="none" style={{ gap: t.spacing.xs }}>
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {options.map((o) => (
          <Chip key={o} label={getLabel(o)} selected={value.includes(o)} onToggle={() => toggle(o)} />
        ))}
      </View>
      {error ? (
        <Text variant="caption" tone="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
