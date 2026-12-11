import '../../../lib/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import RouteEdit from '../../../app/route-edit';
import { useRouteDraft } from '../draftStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), navigate: jest.fn(), replace: jest.fn() }, useNavigation: () => ({ addListener: () => () => undefined, dispatch: jest.fn() }) }));
jest.mock('../api', () => ({ useSaveRoute: () => ({ mutate: jest.fn(), isPending: false, error: null, reset: jest.fn() }) }));
jest.mock('../../../components/ui/useUnsavedChanges', () => ({ useUnsavedChanges: () => (go: () => void) => go() }));

const stop = (name: string, lng: number) => ({ name, stopType: 'waypoint' as const, placeId: null, lng, lat: 40, note: '' });

describe('route editor', () => {
  it('shows points as single lines that open their details', async () => {
    const st = useRouteDraft.getState();
    st.start({ id: null, title: 'İznik', modes: ['car'], startsOn: null, endsOn: null, notes: '', stops: [] });
    st.setPicking(false, 'start');
    st.addPicked(stop('Kadıköy', 29));
    st.setPicking(false, 'end');
    st.addPicked(stop('İznik Gölü', 29.5));
    st.setPicking(false, 'stop');
    st.addPicked(stop('Bursa', 29.2));
    await render(
      <QueryClientProvider client={new QueryClient()}>
        <RouteEdit />
      </QueryClientProvider>,
    );
    expect(screen.getByText('Kadıköy')).toBeTruthy();
    expect(screen.getByText('Bursa')).toBeTruthy();
    expect(screen.getByText('İznik Gölü')).toBeTruthy();
    // Details are closed: no name fields yet.
    expect(screen.queryByDisplayValue('Bursa')).toBeNull();
    await fireEvent.press(screen.getByText('Bursa'));
    expect(screen.getByDisplayValue('Bursa')).toBeTruthy();
    // The middle stop sits between start and end.
    expect(useRouteDraft.getState().draft.stops.map((s) => s.name)).toEqual(['Kadıköy', 'Bursa', 'İznik Gölü']);
  });
});
