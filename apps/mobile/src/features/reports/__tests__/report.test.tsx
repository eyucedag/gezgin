import '../../../lib/i18n';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Report from '../../../app/report';

const mockMutate = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: () => ({ kind: 'message', id: '00000000-0000-4000-8000-000000000001', name: 'Bora İ.' }),
}));
jest.mock('../api', () => ({ useReportContent: () => ({ mutate: mockMutate, isPending: false, error: null }) }));

const sendButton = () => screen.getByRole('button', { name: 'Şikâyeti gönder' });

describe('report screen', () => {
  it('needs a reason; "Diğer" needs a 10+ character explanation; tells that only this message is seen', async () => {
    await render(
      <QueryClientProvider client={new QueryClient()}>
        <Report />
      </QueryClientProvider>,
    );
    expect(screen.getByText(/yalnızca bu mesajı görür/)).toBeTruthy();
    expect(sendButton().props.accessibilityState?.disabled).toBe(true);
    await fireEvent.press(screen.getByText('Diğer'));
    expect(sendButton().props.accessibilityState?.disabled).toBe(true);
    await fireEvent.changeText(screen.getByLabelText('Açıklama'), 'Sürekli rahatsız ediyor');
    await fireEvent.press(sendButton());
    expect(mockMutate.mock.calls[0]?.[0]).toMatchObject({ kind: 'message', reason: 'other', details: 'Sürekli rahatsız ediyor' });
  });
});
