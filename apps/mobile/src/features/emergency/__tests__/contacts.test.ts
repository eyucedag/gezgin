import { act } from '@testing-library/react-native';
import { EMERGENCY_CONTACTS_MAX, dialable, emergencyContactSchema, smsUrl, useEmergencyContacts } from '../contacts';

jest.mock('expo-secure-store', () => {
  const mem = new Map<string, string>();
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
    getItemAsync: (k: string) => Promise.resolve(mem.get(k) ?? null),
    setItemAsync: (k: string, v: string) => Promise.resolve(void mem.set(k, v)),
    deleteItemAsync: (k: string) => Promise.resolve(void mem.delete(k)),
  };
});

describe('emergency contacts', () => {
  it('validates phone numbers', () => {
    expect(emergencyContactSchema.safeParse({ id: '1', name: 'Anne', phone: '+90 532 000 00 00' }).success).toBe(true);
    expect(emergencyContactSchema.safeParse({ id: '1', name: 'Anne', phone: 'abc' }).success).toBe(false);
    expect(emergencyContactSchema.safeParse({ id: '1', name: ' ', phone: '112' }).success).toBe(false);
  });
  it('builds dial and SMS links per platform', () => {
    expect(dialable('+90 (532) 000-00-00')).toBe('+905320000000');
    expect(smsUrl('0532 000', 'Konum: 1,2', 'ios')).toBe('sms:0532000&body=Konum%3A%201%2C2');
    expect(smsUrl('0532 000', 'x', 'android')).toBe('sms:0532000?body=x');
  });
  it('keeps at most five contacts and edits in place', () => {
    const s = () => useEmergencyContacts.getState();
    act(() => {
      for (let i = 0; i < EMERGENCY_CONTACTS_MAX; i++) s().save({ id: String(i), name: `K${i}`, phone: '112', relation: '' });
    });
    expect(s().save({ id: 'x', name: 'Fazla', phone: '112', relation: '' })).toBe(false);
    act(() => void s().save({ id: '0', name: 'Anne', phone: '112', relation: 'anne' }));
    expect(s().contacts[0]?.name).toBe('Anne');
    act(() => s().remove('0'));
    expect(s().contacts).toHaveLength(EMERGENCY_CONTACTS_MAX - 1);
  });
});
