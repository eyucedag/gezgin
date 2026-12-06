import { fireEvent, render, screen } from '@testing-library/react-native';
import i18n from '../../../lib/i18n';
import { MapControls } from '../MapControls';
import { MapPickOverlays } from '../MapPickOverlays';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const tr = (k: string) => i18n.t(k);

describe('map overlays', () => {
  it('the place picker wins over the route picker', async () => {
    const onConfirm = jest.fn();
    await render(<MapPickOverlays picking routePicking chatPick={null} getCenter={() => [0, 0]} onConfirmPlace={onConfirm} onCancelPlace={jest.fn()} />);
    expect(screen.getByText(tr('place.pick.hint'))).toBeTruthy();
    expect(screen.queryByText(tr('routes.pickHint'))).toBeNull();
    await fireEvent.press(screen.getByText(tr('place.pick.confirm')));
    expect(onConfirm).toHaveBeenCalled();
  });
  it('renders nothing when no pick mode is on', async () => {
    const { toJSON } = await render(<MapPickOverlays picking={false} routePicking={false} chatPick={null} getCenter={() => [0, 0]} onConfirmPlace={jest.fn()} onCancelPlace={jest.fn()} />);
    expect(toJSON()).toBeNull();
  });
  it('controls: guests have no search button; zoom buttons call back', async () => {
    const onZoom = jest.fn();
    const props = { baseMode: 'standard' as const, onBaseMode: jest.fn(), hidden: false, emergencyOn: false, onToggleEmergency: jest.fn(), onSearch: jest.fn(), onZoom, onStartPicking: jest.fn(), locating: false, onLocate: jest.fn(), bearing: 0, onResetNorth: jest.fn() };
    const { rerender } = await render(<MapControls {...props} guest />);
    expect(screen.queryByLabelText(tr('search.open'))).toBeNull();
    await fireEvent.press(screen.getByLabelText(tr('map.zoomIn')));
    expect(onZoom).toHaveBeenCalledWith(1);
    await rerender(<MapControls {...props} guest={false} bearing={30} />);
    expect(screen.getByLabelText(tr('search.open'))).toBeTruthy();
    expect(screen.getByLabelText(tr('map.resetNorth'))).toBeTruthy();
  });
  it('layers button opens the base-map choices', async () => {
    const onBaseMode = jest.fn();
    const props = { baseMode: 'standard' as const, onBaseMode, hidden: false, guest: false, emergencyOn: false, onToggleEmergency: jest.fn(), onSearch: jest.fn(), onZoom: jest.fn(), onStartPicking: jest.fn(), locating: false, onLocate: jest.fn(), bearing: 0, onResetNorth: jest.fn() };
    await render(<MapControls {...props} />);
    expect(screen.queryByText(tr('map.baseMode.satellite'))).toBeNull();
    await fireEvent.press(screen.getByLabelText(tr('map.baseMode.open')));
    await fireEvent.press(screen.getByText(tr('map.baseMode.satellite')));
    expect(onBaseMode).toHaveBeenCalledWith('satellite');
    expect(screen.queryByText(tr('map.baseMode.satellite'))).toBeNull();
  });
});
