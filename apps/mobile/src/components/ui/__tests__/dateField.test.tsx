import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Platform, Text } from 'react-native';
import '../../../lib/i18n';
import { DateField, joinDate, splitDate } from '../DateField';

type AndroidOpts = {
  value: Date;
  minimumDate: Date;
  maximumDate: Date;
  startOnYearSelection?: boolean;
  neutralButton?: { label: string };
  onChange: (e: { type: string }, d?: Date) => void;
};
const mockOpen = jest.fn<void, [AndroidOpts]>();
jest.mock('@react-native-community/datetimepicker', () => {
  const { Text: RNText } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: ({ onValueChange }: { onValueChange: (e: unknown, d: Date) => void }) => (
      <RNText accessibilityRole="button" onPress={() => onValueChange({}, new Date(2027, 2, 14, 12))}>
        wheel
      </RNText>
    ),
    DateTimePickerAndroid: { open: (o: AndroidOpts) => mockOpen(o) },
  };
});

function Harness({ initial = '', startOnYear }: { initial?: string; startOnYear?: boolean }) {
  const [v, setV] = useState(initial);
  return (
    <>
      <DateField label="Başlangıç" value={v} onChange={setV} minYear={2026} maxYear={2028} defaultYear={2026} startOnYear={startOnYear} />
      <Text testID="value">{v}</Text>
    </>
  );
}

describe('splitDate / joinDate', () => {
  it('reads GG.AA.YYYY and rejects impossible dates', () => {
    expect(splitDate('05.12.2026')).toEqual({ d: 5, m: 12, y: 2026 });
    expect(splitDate('29.02.2025')).toBeNull();
    expect(splitDate('')).toBeNull();
    expect(joinDate({ d: 1, m: 2, y: 2027 })).toBe('01.02.2027');
  });
});

describe('DateField on iOS', () => {
  it('opens the system wheel in a window and saves on Done', async () => {
    Platform.OS = 'ios';
    await render(<Harness />);
    await fireEvent.press(screen.getByRole('button', { name: /Başlangıç/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'wheel' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tamam' }));
    expect(screen.getByTestId('value')).toHaveTextContent('14.03.2027');
  });
});

describe('DateField on Android', () => {
  beforeEach(() => {
    Platform.OS = 'android';
    mockOpen.mockClear();
  });
  it('opens the system dialog with limits and applies the picked date', async () => {
    await render(<Harness initial="05.06.2027" startOnYear />);
    await fireEvent.press(screen.getByRole('button', { name: /Başlangıç/ }));
    const o = mockOpen.mock.calls[0]?.[0];
    expect(o?.value.getFullYear()).toBe(2027);
    expect(o?.minimumDate.getFullYear()).toBe(2026);
    expect(o?.maximumDate.getFullYear()).toBe(2028);
    expect(o?.startOnYearSelection).toBe(true);
    expect(o?.neutralButton?.label).toBe('Temizle');
    o?.onChange({ type: 'set' }, new Date(2028, 0, 9, 12));
    expect(await screen.findByText('09.01.2028')).toBeTruthy();
  });
  it('clears with the neutral button and ignores dismiss', async () => {
    await render(<Harness initial="05.06.2027" />);
    await fireEvent.press(screen.getByRole('button', { name: /Başlangıç/ }));
    const o = mockOpen.mock.calls[0]?.[0];
    o?.onChange({ type: 'dismissed' });
    expect(screen.getByTestId('value')).toHaveTextContent('05.06.2027');
    o?.onChange({ type: 'neutralButtonPressed' });
    expect(await screen.findByTestId('value')).toHaveTextContent('');
  });
});
