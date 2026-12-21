import { render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import i18n from '../../../lib/i18n';
import { SensorHelp } from '../SensorHelp';

const t = (k: string): string => i18n.t(k);
const original = Platform.OS;
afterEach(() => {
  Platform.OS = original;
});

describe('SensorHelp', () => {
  it.each([
    ['ios', 'compassIos'],
    ['android', 'compassAndroid'],
  ] as const)('compass on %s: shows that platform text only, no button', async (os, key) => {
    Platform.OS = os;
    await render(<SensorHelp kind="compass" />);
    expect(screen.getByText(t(`tools.sensorHelp.${key}`))).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([
    ['ios', 'altitudeIos', 'altitudeAndroid'],
    ['android', 'altitudeAndroid', 'altitudeIos'],
  ] as const)('altitude on %s: platform text plus the calibration state', async (os, shown, hidden) => {
    Platform.OS = os;
    await render(<SensorHelp kind="altitude" note="Basınç kalibre" />);
    expect(screen.getByText(t(`tools.sensorHelp.${shown}`))).toBeTruthy();
    expect(screen.queryByText(t(`tools.sensorHelp.${hidden}`))).toBeNull();
    expect(screen.getByText('Basınç kalibre')).toBeTruthy();
  });
});
