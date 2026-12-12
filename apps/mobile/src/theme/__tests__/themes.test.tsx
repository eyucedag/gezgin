import { themes } from '@gezgin/design-tokens';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ThemeProvider, buildTheme, useTheme } from '..';
import { LEGACY_THEMES, useThemeStore } from '../themeStore';

function Probe() {
  const t = useTheme();
  return <Text>{`${t.name}:${t.colors.header}`}</Text>;
}

describe('colour themes', () => {
  it('defaults to green', () => {
    expect(buildTheme('light').colors).toBe(themes.green.light);
  });

  it('the provider follows the chosen theme and scheme', async () => {
    useThemeStore.setState({ preference: 'dark', palette: 'blue' });
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByText(`blue:${themes.blue.dark.header}`)).toBeTruthy();
  });

  it('every retired theme maps to a theme that exists', () => {
    for (const name of ['forest', 'sea', 'sunset', 'olive', 'glacier', 'lavender']) {
      const to = LEGACY_THEMES[name];
      expect(to && to in themes).toBe(true);
    }
  });
});
