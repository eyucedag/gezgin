import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import '../../../lib/i18n';
import { DateField, joinDate, splitDate } from '../DateField';

describe('splitDate / joinDate', () => {
  it('reads GG.AA.YYYY and rejects impossible dates', () => {
    expect(splitDate('05.12.2026')).toEqual({ d: 5, m: 12, y: 2026 });
    expect(splitDate('29.02.2025')).toBeNull();
    expect(splitDate('')).toBeNull();
    expect(joinDate({ d: 1, m: 2, y: 2027 })).toBe('01.02.2027');
  });
});

describe('DateField', () => {
  function Harness({ initial = '' }: { initial?: string }) {
    const [v, setV] = useState(initial);
    return (
      <>
        <DateField label="Başlangıç" value={v} onChange={setV} minYear={2026} maxYear={2028} defaultYear={2026} />
        <Text testID="value">{v}</Text>
      </>
    );
  }

  it('opens a day / month / year window and saves the choice', async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByRole('button', { name: /Başlangıç/ }));
    await fireEvent.press(screen.getByRole('button', { name: '14' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Mart' }));
    await fireEvent.press(screen.getByRole('button', { name: '2027' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tamam' }));
    expect(screen.getByTestId('value')).toHaveTextContent('14.03.2027');
  });

  it('clamps the day to the chosen month and can clear', async () => {
    await render(<Harness initial="31.01.2027" />);
    await fireEvent.press(screen.getByRole('button', { name: /Başlangıç/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Şubat' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tamam' }));
    expect(screen.getByTestId('value')).toHaveTextContent('28.02.2027');
    await fireEvent.press(screen.getByRole('button', { name: /Başlangıç/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Temizle' }));
    expect(screen.getByTestId('value')).toHaveTextContent('');
  });
});
