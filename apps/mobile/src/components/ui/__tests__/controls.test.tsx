import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import '../../../lib/i18n';
import { Button } from '../Button';
import { ChipGroup } from '../ChipGroup';

describe('Button', () => {
  it('fires onPress and exposes accessibility role', async () => {
    const onPress = jest.fn();
    await render(<Button label="Kaydet" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Kaydet' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is disabled and busy while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Kaydet" loading onPress={onPress} />);
    const btn = screen.getByRole('button', { name: 'Kaydet' });
    expect(btn).toBeDisabled();
    await fireEvent.press(btn);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('ChipGroup', () => {
  function Harness({ max }: { max?: number }) {
    const [value, setValue] = useState<string[]>([]);
    return <ChipGroup label="Seç" options={['a', 'b', 'c']} value={value} onChange={setValue} getLabel={(o) => o.toUpperCase()} max={max} />;
  }

  it('toggles selection with checkbox semantics', async () => {
    await render(<Harness />);
    const a = screen.getByRole('checkbox', { name: 'A' });
    expect(a).not.toBeChecked();
    await fireEvent.press(a);
    expect(screen.getByRole('checkbox', { name: 'A' })).toBeChecked();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'A' }));
    expect(screen.getByRole('checkbox', { name: 'A' })).not.toBeChecked();
  });

  it('respects the maximum', async () => {
    await render(<Harness max={1} />);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'A' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'B' }));
    expect(screen.getByRole('checkbox', { name: 'A' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'B' })).not.toBeChecked();
  });
});
