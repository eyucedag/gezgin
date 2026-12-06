import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import i18n from '../../../lib/i18n';
import EmergencyContacts from '../../../app/emergency-contacts';
import { useEmergencyContacts } from '../contacts';

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
  getItemAsync: () => Promise.resolve(null),
  setItemAsync: () => Promise.resolve(),
  deleteItemAsync: () => Promise.resolve(),
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'new-id' }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const tr = (k: string) => i18n.t(k);

describe('emergency contacts screen', () => {
  it('rejects an invalid phone and saves a valid contact', async () => {
    await render(
      <QueryClientProvider client={new QueryClient()}>
        <EmergencyContacts />
      </QueryClientProvider>,
    );
    await fireEvent.changeText(screen.getByLabelText(tr('emergencyContacts.name')), 'Anne');
    await fireEvent.changeText(screen.getByLabelText(tr('emergencyContacts.phone')), 'abc');
    await fireEvent.press(screen.getByText(tr('common.save')));
    expect(screen.getByText(tr('validation.emergencyContact.phoneInvalid'))).toBeTruthy();
    expect(useEmergencyContacts.getState().contacts).toHaveLength(0);
    await fireEvent.changeText(screen.getByLabelText(tr('emergencyContacts.phone')), '0532 000 00 00');
    await fireEvent.press(screen.getByText(tr('common.save')));
    expect(useEmergencyContacts.getState().contacts).toEqual([{ id: 'new-id', name: 'Anne', phone: '0532 000 00 00', relation: '' }]);
    expect(screen.getByText('0532 000 00 00')).toBeTruthy();
  });
});
