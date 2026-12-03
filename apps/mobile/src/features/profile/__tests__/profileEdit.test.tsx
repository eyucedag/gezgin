import { profileResolver } from '../ProfileForm';

jest.mock('../api', () => ({}));
jest.mock('../avatar', () => ({}));

const initial = {
  username: 'admin01',
  firstName: 'Ece',
  lastName: 'Y',
  city: '',
  birthDate: '31.02.1990', // an old value newer rules reject
  accent: 'forest' as const,
  bio: '',
  travelStyles: ['tent' as const],
  languages: ['tr' as const],
  interests: [],
  skills: [],
  customSkills: [],
};
const run = (mode: 'create' | 'update', values: typeof initial) =>
  profileResolver(mode, initial)(values, undefined, { fields: {}, shouldUseNativeValidation: false } as never);

describe('profile form validation', () => {
  it('editing: an old username like "admin01" and untouched invalid fields do not block saving a change', async () => {
    const r = await run('update', { ...initial, city: 'İzmir' });
    expect(r.errors).toEqual({});
    expect(r.values).toMatchObject({ username: 'admin01', city: 'İzmir' });
  });

  it('editing: a field the user changed is still validated', async () => {
    const r = await run('update', { ...initial, birthDate: '99.99.9999' });
    expect(Object.keys(r.errors)).toEqual(['birthDate']);
  });

  it('creating an account: reserved usernames are refused', async () => {
    const r = await run('create', { ...initial, birthDate: '' });
    expect(Object.keys(r.errors)).toContain('username');
  });
});
