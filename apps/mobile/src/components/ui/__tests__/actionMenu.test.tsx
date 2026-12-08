import '../../../lib/i18n';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ActionMenuHost, showActionMenu } from '../ActionMenu';

describe('action menu on Android', () => {
  const os = Platform.OS;
  beforeAll(() => {
    Platform.OS = 'android';
  });
  afterAll(() => {
    Platform.OS = os;
  });

  it('shows every action (more than three) and a cancel that closes it', async () => {
    const run = jest.fn();
    await render(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <ActionMenuHost />
      </SafeAreaProvider>,
    );
    await act(() =>
      showActionMenu(
        [
          { label: 'A', run },
          { label: 'B', run },
          { label: 'C', run },
          { label: 'D', run, destructive: true },
        ],
        undefined,
        'Vazgeç',
      ),
    );
    for (const l of ['A', 'B', 'C', 'D']) expect(screen.getByText(l)).toBeTruthy();
    await fireEvent.press(screen.getByText('D'));
    expect(run).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('A')).toBeNull();
    await act(() => showActionMenu([{ label: 'A', run }], undefined, 'Vazgeç'));
    await fireEvent.press(screen.getAllByText('Vazgeç').at(-1)!);
    expect(screen.queryByText('A')).toBeNull();
    expect(run).toHaveBeenCalledTimes(1);
  });
});
