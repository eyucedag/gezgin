import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import i18n from '../../../lib/i18n';
import { CalibrationPanel } from '../CalibrationPanel';

const t = (k: string): string => i18n.t(k);

describe('CalibrationPanel', () => {
  it('compass: shows how to calibrate and opens the phone settings', async () => {
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await render(<CalibrationPanel kind="compass" />);
    expect(screen.getByText(t('tools.calibration.compassSteps'))).toBeTruthy();
    await fireEvent.press(screen.getByText(t('tools.calibration.openSettings')));
    expect(open).toHaveBeenCalled();
  });

  it('altitude: explains the pressure sensor and shows the calibration state', async () => {
    await render(<CalibrationPanel kind="altitude" note="Basınç kalibre" />);
    expect(screen.getByText(t('tools.calibration.baroBody'))).toBeTruthy();
    expect(screen.getByText('Basınç kalibre')).toBeTruthy();
  });
});
