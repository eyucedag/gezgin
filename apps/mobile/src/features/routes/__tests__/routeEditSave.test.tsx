import i18n from '../../../lib/i18n';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import RouteEdit from '../../../app/route-edit';
import { fake, renderWithQuery } from '../../../test/fakeSupabase';
import { useRouteDraft } from '../draftStore';
import type { RouteDraft } from '../api';

jest.mock('../../../lib/supabase', () => require('../../../test/fakeSupabase').supabaseModule);
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), navigate: jest.fn(), replace: jest.fn() },
  useNavigation: () => ({ addListener: () => () => undefined, dispatch: jest.fn() }),
}));
jest.mock('../../../components/ui/useUnsavedChanges', () => ({ useUnsavedChanges: () => Object.assign((go: () => void) => go(), { afterSave: (stay: () => void) => stay() }) }));
// The native date picker is replaced by a text box that takes "GG.AA.YYYY".
jest.mock('../../../components/ui/DateField', () => {
  const actual = jest.requireActual('../../../components/ui/DateField');
  const { TextInput: Input } = jest.requireActual('react-native');
  return {
    ...actual,
    DateField: ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
      <Input accessibilityLabel={label} value={value} onChangeText={onChange} />
    ),
  };
});

const t = (k: string, o: Record<string, unknown> = {}): string => i18n.t(k, o);
const opt = (k: string) => `${t(k)} (${t('common.optional')})`;
const stop = (name: string, lng: number) => ({ name, stopType: 'waypoint' as const, placeId: null, lng, lat: 40, note: '' });

/** A new route with a start, an end and one stop between them. */
function newRoute(title = 'İznik turu') {
  const st = useRouteDraft.getState();
  st.start({ id: null, title, modes: ['car'], startsOn: null, endsOn: null, notes: '', stops: [] });
  st.setPicking(false, 'start');
  st.addPicked(stop('Kadıköy', 29));
  st.setPicking(false, 'end');
  st.addPicked(stop('İznik Gölü', 29.5));
  st.setPicking(false, 'stop');
  st.addPicked({ ...stop('Bursa', 29.2), stopType: 'supply' });
}

const savedArgs = () => fake.calls().filter(([n]) => n === 'save_route_v2').map(([, a]) => a as Record<string, unknown>);
const pressSave = () => fireEvent.press(screen.getByText(t('common.save')));

beforeEach(() => {
  fake.reset();
  jest.clearAllMocks();
});
afterEach(() => jest.restoreAllMocks());

describe('saving a route', () => {
  it('a new route is saved with the route dates on its start and end, then opens its page', async () => {
    newRoute('  İznik turu  ');
    fake.rpcData.save_route_v2 = 'r1';
    await renderWithQuery(<RouteEdit />);
    await fireEvent.press(screen.getByText(t('routes.details')));
    await fireEvent.changeText(screen.getByLabelText(opt('routes.startsOn')), '01.06.2027');
    await fireEvent.changeText(screen.getByLabelText(opt('routes.endsOn')), '05.06.2027');
    await pressSave();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/route/[id]', params: { id: 'r1' } }));
    const [a] = savedArgs();
    expect(a).toMatchObject({ p_id: null, p_title: 'İznik turu', p_modes: ['car'], p_starts_on: '2027-06-01', p_ends_on: '2027-06-05', p_expected_version: null });
    expect(a?.p_stops).toEqual([
      { name: 'Kadıköy', stop_type: 'waypoint', lng: 29, lat: 40, note: '', starts_on: '2027-06-01', ends_on: null },
      { name: 'Bursa', stop_type: 'supply', lng: 29.2, lat: 40, note: '', starts_on: null, ends_on: null },
      { name: 'İznik Gölü', stop_type: 'waypoint', lng: 29.5, lat: 40, note: '', starts_on: '2027-06-05', ends_on: null },
    ]);
  });

  it('refuses a short title, an unnamed stop and an end date before the start', async () => {
    newRoute('İ');
    await renderWithQuery(<RouteEdit />);
    await pressSave();
    expect(screen.getByText(t('routes.errors.title'))).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText(t('routes.title')), 'İznik turu');
    await fireEvent.press(screen.getByText('Bursa'));
    await fireEvent.changeText(screen.getByDisplayValue('Bursa'), '   ');
    await pressSave();
    expect(screen.getByText(t('routes.errors.stopName'))).toBeTruthy();

    await fireEvent.changeText(screen.getAllByDisplayValue('   ')[0]!, 'Bursa');
    await fireEvent.press(screen.getByText(t('routes.details')));
    await fireEvent.changeText(screen.getByLabelText(opt('routes.startsOn')), '10.06.2027');
    await fireEvent.changeText(screen.getByLabelText(opt('routes.endsOn')), '01.06.2027');
    await pressSave();
    expect(screen.getByText(t('routes.errors.dates'))).toBeTruthy();
    expect(savedArgs()).toHaveLength(0);
  });

  it('a stop that ends before it starts is refused', async () => {
    newRoute();
    const bursa = useRouteDraft.getState().draft.stops[1]!;
    useRouteDraft.getState().updateStop(bursa.key, { startsOn: '2027-06-03', endsOn: '2027-06-02' });
    await renderWithQuery(<RouteEdit />);
    await pressSave();
    expect(screen.getByText(t('routes.errors.dates'))).toBeTruthy();
    expect(savedArgs()).toHaveLength(0);
  });

  it('asks before overwriting stops someone else saved meanwhile', async () => {
    const draft: RouteDraft = {
      id: 'r9', title: 'Kapadokya', modes: ['walking'], startsOn: null, endsOn: null, notes: '',
      stops: [{ key: 'a', ...stop('Göreme', 34.8) }, { key: 'b', ...stop('Uçhisar', 34.8) }], baseVersion: 4,
    };
    useRouteDraft.getState().start(draft);
    fake.rpcErrors.save_route_v2 = { code: 'P0412', message: 'stale' };
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await renderWithQuery(<RouteEdit />);
    await pressSave();
    await waitFor(() => expect(alert).toHaveBeenCalled());
    expect(savedArgs()[0]).toMatchObject({ p_id: 'r9', p_expected_version: 4 });
    expect(router.back).not.toHaveBeenCalled();

    // "Save anyway" sends without the version check and stays on the editor (an edited route is not left after saving).
    delete fake.rpcErrors.save_route_v2;
    fake.rpcData.save_route_v2 = 'r9';
    const buttons = alert.mock.calls[0]?.[2] ?? [];
    await act(async () => buttons.find((b) => b.text === t('routes.conflict.overwrite'))?.onPress?.());
    await waitFor(() => expect(savedArgs()).toHaveLength(2));
    expect(savedArgs()[1]).toMatchObject({ p_id: 'r9', p_expected_version: null });
    expect(router.back).not.toHaveBeenCalled();
  });

  it('other save errors are shown on the screen', async () => {
    newRoute();
    fake.rpcErrors.save_route_v2 = { code: '42501', message: 'no' };
    await renderWithQuery(<RouteEdit />);
    await pressSave();
    expect(await screen.findByText(t('errors.forbidden'))).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('ordering points', () => {
  it('the end stays last: stops cannot move past it, and removing it leaves no end', async () => {
    newRoute();
    await renderWithQuery(<RouteEdit />);
    const names = () => useRouteDraft.getState().draft.stops.map((s) => s.name);
    const down = screen.getAllByLabelText(t('routes.moveDown'));
    // [start, Bursa, end]: Bursa cannot move below the end; the start can move down.
    await fireEvent.press(down[1]!);
    expect(names()).toEqual(['Kadıköy', 'Bursa', 'İznik Gölü']);
    await fireEvent.press(down[0]!);
    expect(names()).toEqual(['Bursa', 'Kadıköy', 'İznik Gölü']);

    await fireEvent.press(screen.getAllByLabelText(t('routes.removeStop'))[2]!);
    expect(names()).toEqual(['Bursa', 'Kadıköy']);
    expect(useRouteDraft.getState().hasEnd).toBe(false);
    // With no end, the end can be picked again.
    expect(screen.getByText(t('routes.pickEnd'))).toBeTruthy();
    await fireEvent.press(screen.getByText(t('routes.pickEnd')));
    expect(useRouteDraft.getState()).toMatchObject({ picking: true, pickTarget: 'end' });
    expect(router.navigate).toHaveBeenCalledWith('/');
  });

  it('search for a point remembers where it goes', async () => {
    newRoute();
    await renderWithQuery(<RouteEdit />);
    await fireEvent.press(screen.getAllByText(t('routes.searchPoint'))[0]!);
    expect(useRouteDraft.getState()).toMatchObject({ picking: false, pickTarget: 'stop' });
    expect(router.push).toHaveBeenCalledWith({ pathname: '/search', params: { lng: '29.5', lat: '40', from: 'map', routePick: 'editor' } });
  });
});
