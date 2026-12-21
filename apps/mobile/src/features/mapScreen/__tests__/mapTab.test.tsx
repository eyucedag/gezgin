import i18n from '../../../lib/i18n';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import MapTab from '../../../app/(tabs)/index';
import { useAuthStore } from '../../auth/authStore';
import { usePlaceFilters } from '../../places/filterStore';
import { useRouteDraft } from '../../routes/draftStore';
import { fake, renderWithQuery } from '../../../test/fakeSupabase';

jest.mock('../../../lib/supabase', () => require('../../../test/fakeSupabase').supabaseModule);
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useIsFocused: () => true }));

/** What the screen passed to the map last time, and the map's commands. */
const mockMap = {
  props: {} as Record<string, unknown> & {
    onReady: () => void;
    onError: (e: { code: string }) => void;
    onPlacePress: (id: string) => void;
    onFriendPress: (u: string) => void;
    onLongPress?: (p: [number, number]) => void;
    longPressEnabled: boolean;
  },
  reload: jest.fn(),
  zoomBy: jest.fn(),
  resetNorth: jest.fn(),
};
jest.mock('../../map/MapView', () => ({
  MapView: jest.requireActual('react').forwardRef(function FakeMap(props: typeof mockMap.props, ref: unknown) {
    mockMap.props = props;
    jest.requireActual('react').useImperativeHandle(ref, () => ({ reload: mockMap.reload, zoomBy: mockMap.zoomBy, resetNorth: mockMap.resetNorth }));
    return null;
  }),
}));

const mockLoc = {
  status: 'idle' as string,
  location: null as { lng: number; lat: number } | null,
  locate: jest.fn(async () => ({ lng: 1, lat: 2 })),
  autoLocate: jest.fn(),
  requestPermission: jest.fn(async () => null),
  dismiss: jest.fn(),
};
jest.mock('../../map/useCurrentLocation', () => ({ useCurrentLocation: () => mockLoc }));
jest.mock('../../map/useUserHeading', () => ({ useUserHeading: (active: boolean) => (active ? 135 : null) }));

const mockCamera = { flyToLocation: jest.fn(), onMapReady: jest.fn(), onFocus: null as null | ((f: { placeId?: string }) => void) };
jest.mock('../useMapCamera', () => ({
  useMapCamera: (a: { onFocus: (f: { placeId?: string }) => void }) => {
    mockCamera.onFocus = a.onFocus;
    return { bbox: [26, 36, 45, 42], zoom: 9, bearing: 0, center: { current: [32.85, 39.93] }, onCameraChange: jest.fn(), flyToLocation: mockCamera.flyToLocation, onMapReady: mockCamera.onMapReady };
  },
}));

const mockFriend = { username: 'ayse', label: 'Ayşe', lng: 30, lat: 40, avatarUrl: null };
jest.mock('../useMapData', () => ({
  useMapData: () => ({
    categories: ['camping'], visiblePlaces: [], densityPoints: [], friends: [mockFriend],
    placesError: null, alertLevel: 'warning', alertList: [{ title: 'Fırtına uyarısı' }], filterEmpty: false,
  }),
}));

const mockDetail = { data: null as null | { id: string; category: string; subcategory: string } };
jest.mock('../../places/api', () => ({ useIsAdmin: () => false, usePlaceDetail: () => mockDetail }));
// Heavy parts drawn elsewhere: stand-ins that show what they were given.
jest.mock('../../places/PlaceSheet', () => ({
  PlaceSheet: ({ placeId }: { placeId: string | null }) => {
    const { Text: T } = jest.requireActual('react-native');
    return placeId ? <T>{`sheet:${placeId}`}</T> : null;
  },
}));
jest.mock('../MapSelectionCard', () => ({
  MapSelectionCard: (p: { friend: { username: string } | null; guestHint: boolean }) => {
    const { Text: T } = jest.requireActual('react-native');
    return (
      <>
        {p.friend ? <T>{`friend:${p.friend.username}`}</T> : null}
        {p.guestHint ? <T>guest-hint</T> : null}
      </>
    );
  },
}));
const mockPicks = [{ id: 'd1', lng: 29.1, lat: 41.1, category: 'nature', subcategory: 'cave' }];
jest.mock('../useDailyPicks', () => ({ useDailyPicks: (loc: unknown) => (loc ? mockPicks : []) }));
jest.mock('../DailyPicks', () => ({
  DailyPicks: ({ hidden }: { hidden: boolean }) => {
    const { Text: T } = jest.requireActual('react-native');
    return hidden ? null : <T>daily-picks</T>;
  },
}));
jest.mock('../../places/CategoryRail', () => ({ CategoryRail: () => null, SubcategoryChips: () => null }));
jest.mock('../../tools/MapInfoStrip', () => ({ MapInfoStrip: () => null }));
jest.mock('../../map/LocationPermissionSheet', () => ({
  LocationPermissionSheet: ({ visible, onAllow }: { visible: boolean; onAllow: () => void }): ReactNode => {
    const { Pressable: P, Text: T } = jest.requireActual('react-native');
    return visible ? (
      <P onPress={onAllow}>
        <T>allow-location</T>
      </P>
    ) : null;
  },
}));

const t = (k: string, o: Record<string, unknown> = {}): string => i18n.t(k, o);

/** Re-renders the screen in place (keeping its state) after a stand-in's value was changed. */
let refresh: () => void = () => undefined;
function Host() {
  const [, set] = useState(0);
  refresh = () => set((n) => n + 1);
  return <MapTab />;
}
const rerender = () => act(async () => refresh());

async function renderReady() {
  await renderWithQuery(<Host />);
  await act(async () => mockMap.props.onReady());
}

beforeEach(() => {
  fake.reset();
  jest.clearAllMocks();
  Object.assign(mockLoc, { status: 'idle', location: null });
  mockDetail.data = null;
  useAuthStore.setState({ session: null, guest: false });
  useRouteDraft.getState().setPicking(false);
  usePlaceFilters.getState().clear();
});

describe('map tab', () => {
  it('waits for the map, then shows the controls; a broken map can be retried', async () => {
    await renderWithQuery(<Host />);
    expect(screen.getByLabelText(t('map.loading'))).toBeTruthy();
    expect(screen.queryByLabelText(t('map.zoomIn'))).toBeNull();

    // A script error inside a working map is not a broken map.
    await act(async () => mockMap.props.onError({ code: 'runtime' }));
    expect(screen.queryByText(t('map.error.title'))).toBeNull();
    await act(async () => mockMap.props.onError({ code: 'style' }));
    expect(screen.getByText(t('map.error.title'))).toBeTruthy();
    await fireEvent.press(screen.getByText(t('common.retry')));
    expect(mockMap.reload).toHaveBeenCalled();
    expect(screen.getByLabelText(t('map.loading'))).toBeTruthy();

    await act(async () => mockMap.props.onReady());
    expect(mockCamera.onMapReady).toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText(t('map.zoomIn')));
    expect(mockMap.zoomBy).toHaveBeenCalledWith(1);
  });

  it('search starts from my location when known, otherwise from the map centre', async () => {
    await renderReady();
    await fireEvent.press(screen.getByLabelText(t('search.open')));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/search', params: { lng: '32.85', lat: '39.93', from: 'map' } });
    mockLoc.location = { lng: 29.1, lat: 41 };
    await rerender();
    await fireEvent.press(screen.getByLabelText(t('search.open')));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/search', params: { lng: '29.1', lat: '41', from: 'me' } });
  });

  it('a long press opens the new place form at that point; guests cannot add', async () => {
    await renderReady();
    expect(mockMap.props.longPressEnabled).toBe(true);
    await act(async () => mockMap.props.onLongPress?.([29.6377, 36.2018]));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/place-new', params: { lng: '29.6377', lat: '36.2018' } });

    useAuthStore.setState({ guest: true });
    await rerender();
    expect(mockMap.props.longPressEnabled).toBe(false);
    expect(mockMap.props.onLongPress).toBeUndefined();
  });

  it('one card at a time: a place replaces a friend; guests get a sign-in hint instead of the place', async () => {
    await renderReady();
    await act(async () => mockMap.props.onFriendPress('ayse'));
    expect(screen.getByText('friend:ayse')).toBeTruthy();
    await act(async () => mockMap.props.onPlacePress('p1'));
    expect(screen.getByText('sheet:p1')).toBeTruthy();
    expect(screen.queryByText('friend:ayse')).toBeNull();

    useAuthStore.setState({ guest: true });
    await rerender();
    // A guest never sees the place sheet, even for a place opened before.
    expect(screen.queryByText('sheet:p1')).toBeNull();
    await act(async () => mockMap.props.onPlacePress('p2'));
    expect(screen.getByText('guest-hint')).toBeTruthy();
    expect(screen.queryByText('sheet:p2')).toBeNull();
  });

  it("today's picks show for signed-in users, and give way to whatever is open on the map", async () => {
    useAuthStore.setState({ session: { user: { id: 'u1' } } as never, guest: false });
    mockLoc.location = { lng: 29.1, lat: 41 };
    await renderReady();
    expect(screen.getByText('daily-picks')).toBeTruthy();
    // The same places are ringed on the map.
    expect(mockMap.props.highlights).toEqual([{ id: 'd1', lng: 29.1, lat: 41.1 }]);
    // The location dot shows which way the phone points.
    expect(mockMap.props.userHeading).toBe(135);
    await act(async () => mockMap.props.onPlacePress('p1'));
    expect(screen.queryByText('daily-picks')).toBeNull();
    useAuthStore.setState({ session: null, guest: true });
    await rerender();
    expect(screen.queryByText('daily-picks')).toBeNull();
    expect(mockMap.props.highlights).toEqual([]);
  });

  it('a place opened from elsewhere shows even if its category was filtered out', async () => {
    await renderReady();
    await act(async () => mockCamera.onFocus?.({ placeId: 'p7' }));
    expect(screen.getByText('sheet:p7')).toBeTruthy();
    mockDetail.data = { id: 'p7', category: 'water', subcategory: 'fountain' };
    await rerender();
    expect(usePlaceFilters.getState().categories).toContain('water');
  });

  it('the alert banner opens alerts for the visible area; it hides while picking a route point', async () => {
    await renderReady();
    await fireEvent.press(screen.getByText('Fırtına uyarısı'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/alerts', params: { lng: '', lat: '', bbox: '26,36,45,42', clng: '32.85', clat: '39.93' } });
    await act(async () => useRouteDraft.getState().setPicking(true, 'stop'));
    expect(screen.queryByText('Fırtına uyarısı')).toBeNull();
    expect(screen.getByText(t('routes.pickHint'))).toBeTruthy();
  });

  it('location: explain first, then fly there; an error message goes away by itself', async () => {
    jest.useFakeTimers();
    try {
      mockLoc.status = 'needsExplanation';
      await renderReady();
      await fireEvent.press(screen.getByText('allow-location'));
      expect(mockLoc.requestPermission).toHaveBeenCalled();

      mockLoc.status = 'denied';
      await rerender();
      expect(screen.getByText(t('map.location.denied'))).toBeTruthy();
      expect(mockLoc.dismiss).not.toHaveBeenCalled();
      await act(async () => jest.advanceTimersByTime(6000));
      expect(mockLoc.dismiss).toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });
});

