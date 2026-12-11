import '../../../lib/i18n';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { IntroPager } from '../IntroPager';
import { useIntroStore } from '../introStore';

const render = (ui: ReactElement) =>
  rtlRender(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      {ui}
    </SafeAreaProvider>,
  );

describe('IntroPager', () => {
  it('steps through four pages and finishes with "Başla"', async () => {
    const onDone = jest.fn();
    await render(<IntroPager onDone={onDone} />);
    expect(screen.getByLabelText('Sayfa 1 / 4')).toBeTruthy();
    for (let i = 2; i <= 4; i++) {
      await fireEvent.press(screen.getByText('İleri'));
      expect(screen.getByLabelText(`Sayfa ${i} / 4`)).toBeTruthy();
    }
    // Last page: no skip, the main button finishes.
    expect(screen.queryByText('Geç')).toBeNull();
    await fireEvent.press(screen.getByText('Başla'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('"Geç" finishes at once', async () => {
    const onDone = jest.fn();
    await render(<IntroPager onDone={onDone} />);
    expect(screen.getByText('Haritada keşfet')).toBeTruthy();
    await fireEvent.press(screen.getByText('Geç'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe('introStore', () => {
  it('saves only the seen flag', async () => {
    useIntroStore.getState().markSeen();
    expect(useIntroStore.getState().seen).toBe(true);
    const partialize = useIntroStore.persist.getOptions().partialize;
    expect(partialize?.(useIntroStore.getState())).toEqual({ seen: true });
  });
});
