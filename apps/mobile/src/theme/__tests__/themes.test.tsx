import { themes } from '@gezgin/design-tokens';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ThemeProvider, buildTheme, useTheme } from '..';
import { useThemeStore } from '../themeStore';

function Probe() {
  const t = useTheme();
  return <Text>{`${t.name}:${t.colors.header}`}</Text>;
}

describe('colour themes', () => {
  it('defaults to forest', () => {
    expect(buildTheme('light').colors).toBe(themes.forest.light);
  });

  it('the provider follows the chosen theme and scheme', async () => {
    useThemeStore.setState({ preference: 'dark', palette: 'sea' });
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByText(`sea:${themes.sea.dark.header}`)).toBeTruthy();
  });
});
