import '../../../lib/i18n';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Stack, router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { useState } from 'react';
import { Alert, Pressable, Text, type AlertButton } from 'react-native';
import { useUnsavedChanges } from '../useUnsavedChanges';

const saved = jest.fn();

function Editor() {
  const [value, setValue] = useState('');
  const save = () => {
    saved(value);
    leave(() => router.back());
  };
  const leave = useUnsavedChanges({ dirty: value !== '', onSave: save });
  return (
    <>
      <Text>editor</Text>
      <Pressable accessibilityRole="button" onPress={() => setValue('changed')}>
        <Text>change</Text>
      </Pressable>
    </>
  );
}

function Home() {
  return <Text>home</Text>;
}

const renderApp = async () => {
  await renderRouter({ _layout: () => <Stack />, index: Home, editor: Editor }, { initialUrl: '/' });
  await act(async () => router.push('/editor'));
  await screen.findByText('editor');
};

const lastButtons = (spy: jest.SpyInstance): AlertButton[] => (spy.mock.calls.at(-1)?.[2] as AlertButton[] | undefined) ?? [];

describe('useUnsavedChanges', () => {
  let alert: jest.SpyInstance;
  beforeEach(() => {
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    saved.mockClear();
  });
  afterEach(() => alert.mockRestore());

  it('leaves without asking when nothing changed', async () => {
    await renderApp();
    await act(async () => router.back());
    expect(await screen.findByText('home')).toBeTruthy();
    expect(alert).not.toHaveBeenCalled();
  });

  it('asks before leaving with changes; "stay" keeps the screen', async () => {
    await renderApp();
    await fireEvent.press(screen.getByText('change'));
    await act(async () => router.back());
    expect(alert).toHaveBeenCalledTimes(1);
    expect(lastButtons(alert).map((b) => b.style ?? 'default')).toEqual(['cancel', 'destructive', 'default']);
    expect(screen.getByText('editor')).toBeTruthy();
  });

  it('discard leaves without saving', async () => {
    await renderApp();
    await fireEvent.press(screen.getByText('change'));
    await act(async () => router.back());
    await act(async () => lastButtons(alert)[1]?.onPress?.());
    expect(await screen.findByText('home')).toBeTruthy();
    expect(saved).not.toHaveBeenCalled();
  });

  it('save runs the screen save and then leaves', async () => {
    await renderApp();
    await fireEvent.press(screen.getByText('change'));
    await act(async () => router.back());
    await act(async () => lastButtons(alert)[2]?.onPress?.());
    expect(saved).toHaveBeenCalledWith('changed');
    expect(await screen.findByText('home')).toBeTruthy();
    expect(alert).toHaveBeenCalledTimes(1);
  });
});
