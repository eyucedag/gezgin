import '../../../lib/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import AdminLayout from '../../../app/admin/_layout';

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  const Stack = () => <Text>admin-stack</Text>;
  Stack.Screen = () => null;
  return { Stack, router: { push: jest.fn() } };
});
jest.mock('../../app/stackOptions', () => ({ useStackScreenOptions: () => ({}) }));
jest.mock('../../places/api', () => ({ useRoles: () => ({ isPending: false, data: ['traveler', 'admin'] }) }));
let mockAal = 'aal1';
let mockFactor: string | null = 'f1';
const mockVerify = jest.fn();
jest.mock('../mfa', () => ({
  useSessionAal: () => ({ isPending: false, data: mockAal }),
  useStaffFactor: () => ({ isPending: false, isError: false, data: mockFactor }),
  useVerifyStaffCode: () => ({ mutate: mockVerify, isPending: false, error: null }),
}));

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AdminLayout />
    </QueryClientProvider>,
  );

describe('admin two-step verification', () => {
  it('asks for the code in a password-only session', async () => {
    mockAal = 'aal1';
    mockFactor = 'f1';
    await show();
    expect(screen.queryByText('admin-stack')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('6 haneli kod'), '12a3456');
    await fireEvent.press(screen.getByText('Doğrula'));
    expect(mockVerify).toHaveBeenCalledWith({ factorId: 'f1', code: '123456' });
  });

  it('explains the web set-up when no authenticator exists', async () => {
    mockAal = 'aal1';
    mockFactor = null;
    await show();
    expect(screen.getByText('Yönetim sitesini aç')).toBeTruthy();
  });

  it('opens the admin area after verification', async () => {
    mockAal = 'aal2';
    await show();
    expect(screen.getByText('admin-stack')).toBeTruthy();
  });
});
