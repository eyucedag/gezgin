import { act } from '@testing-library/react-native';
import { fake, newQueryClient, renderHookWithQuery } from '../../../test/fakeSupabase';
import { useAuthStore } from '../../auth/authStore';
import { profileKeys, useSaveProfile, useUpdatePrivacy } from '../api';

jest.mock('../../../lib/supabase', () => require('../../../test/fakeSupabase').supabaseModule);
const mockUpload = jest.fn();
jest.mock('../../media/pickImage', () => ({ uploadJpeg: (...a: unknown[]) => mockUpload(...a) }));

const values = {
  username: 'ayse',
  firstName: 'Ayşe',
  lastName: 'Yılmaz',
  city: '  İzmir ',
  birthDate: '',
  accent: 'forest' as const,
  bio: 'Gezgin',
  travelStyles: ['tent' as const],
  languages: ['tr' as const],
  interests: [],
  skills: [],
  customSkills: [],
};
const writes = (method: string) => fake.ops.filter((o) => o.table === 'profiles' && o.method === method).map((o) => o.args[0]);

beforeEach(() => {
  fake.reset();
  mockUpload.mockReset();
  mockUpload.mockResolvedValue('u1/new.jpg');
  useAuthStore.setState({ session: { user: { id: 'u1' } } as never });
});

describe('saving the profile', () => {
  it('creating: inserts the profile with the public short name and stores the private name', async () => {
    const { result } = await renderHookWithQuery(() => useSaveProfile('create'));
    await act(() => result.current.mutateAsync({ values, avatarLocalUri: undefined }));
    expect(writes('insert')).toEqual([expect.objectContaining({ id: 'u1', username: 'ayse', display_name: 'Ayşe Y.', city: 'İzmir', birth_date: null })]);
    expect(fake.calls()).toContainEqual(['set_my_name', { p_first: 'Ayşe', p_last: 'Yılmaz' }]);
  });

  it('editing: a new avatar replaces the old file; an unchanged name is not sent again', async () => {
    const qc = newQueryClient();
    qc.setQueryData(profileKeys.mine('u1'), { avatar_path: 'u1/old.jpg', cover_path: null });
    qc.setQueryData(profileKeys.name('u1'), { firstName: 'Ayşe', lastName: 'Yılmaz' });
    const { result } = await renderHookWithQuery(() => useSaveProfile('update'), qc);
    await act(() => result.current.mutateAsync({ values, avatarLocalUri: 'file://me.jpg' }));
    expect(writes('update')).toEqual([expect.objectContaining({ avatar_path: 'u1/new.jpg', bio: 'Gezgin' })]);
    expect(writes('update')[0]).toMatchObject({ birth_date: null }); // emptied field clears the date
    expect(fake.called('set_my_name')).toBe(false);
    expect(fake.removed).toEqual([{ bucket: 'avatars', paths: ['u1/old.jpg'] }]);
  });

  it('removing the avatar clears it; a failed save deletes the just-uploaded file', async () => {
    const { result } = await renderHookWithQuery(() => useSaveProfile('update'));
    await act(() => result.current.mutateAsync({ values, avatarLocalUri: null }));
    expect(writes('update')[0]).toMatchObject({ avatar_path: null });

    fake.ops.length = 0;
    fake.tableErrors.profiles = { code: '23514', message: 'bad' };
    await act(async () => {
      await expect(result.current.mutateAsync({ values, avatarLocalUri: 'file://me.jpg' })).rejects.toBeTruthy();
    });
    expect(fake.removed).toEqual([{ bucket: 'avatars', paths: ['u1/new.jpg'] }]);
  });
});

it('editing keeps an old birth date that newer rules cannot read', async () => {
  const { result } = await renderHookWithQuery(() => useSaveProfile('update'));
  await act(() => result.current.mutateAsync({ values: { ...values, birthDate: '31.02.1990' }, avatarLocalUri: undefined }));
  expect(writes('update')[0]).not.toHaveProperty('birth_date');
});

describe('privacy switches', () => {
  it('move at once and go back when saving fails', async () => {
    const qc = newQueryClient();
    qc.setQueryData(profileKeys.mine('u1'), { id: 'u1', visibility: 'public' });
    fake.tableErrors.profiles = { code: '42501', message: 'no' };
    const { result } = await renderHookWithQuery(() => useUpdatePrivacy(), qc);
    await act(async () => {
      const p = result.current.mutateAsync({ visibility: 'private' });
      await expect(p).rejects.toBeTruthy();
    });
    expect(writes('update')).toEqual([{ visibility: 'private' }]);
    expect(qc.getQueryData(profileKeys.mine('u1'))).toMatchObject({ visibility: 'public' });
  });
});
