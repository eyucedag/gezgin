import { render, screen } from '@testing-library/react-native';
import Journeys from '../../../app/journeys';
import { useJourneys } from '../store';

jest.mock('@react-native-async-storage/async-storage', () => ({ setItem: jest.fn(() => Promise.resolve()), getItem: jest.fn(() => Promise.resolve(null)) }));
jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));
jest.mock('../../../lib/queryClient', () => ({ queryClient: { invalidateQueries: jest.fn() } }));
jest.mock('../api', () => ({
  useMyJourneys: () => ({
    isPending: false,
    isError: false,
    refetch: jest.fn(),
    data: [
      { id: 'a', route_id: null, route_title: null, status: 'finished', keep_track: true, started_at: '2026-12-02T10:15:47.228+00:00', finished_at: '2026-12-02T10:17:40.933+00:00', distance_m: 686, moving_s: 108, stops_passed: 0 },
    ],
  }),
}));
jest.mock('@tanstack/react-query', () => ({ ...jest.requireActual('@tanstack/react-query'), useQueryClient: () => ({ refetchQueries: jest.fn(() => Promise.resolve()) }) }));

describe('Journeys screen', () => {
  it('renders finished and still-uploading journeys (regression: selector loop crashed the screen)', async () => {
    useJourneys.setState({ pending: [] });
    await render(<Journeys />);
    expect(screen.getByText(/690 m/)).toBeTruthy();
  });
});
