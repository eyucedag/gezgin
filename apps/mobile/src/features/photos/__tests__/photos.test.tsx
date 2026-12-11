import i18n from '../../../lib/i18n';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { fake, renderHookWithQuery, renderWithQuery } from '../../../test/fakeSupabase';
import { useAuthStore } from '../../auth/authStore';
import { PhotoPermissionError, PhotoTooLargeError } from '../../media/pickImage';
import { PlacePhotos } from '../PlacePhotos';
import { useUploadPlacePhoto } from '../api';

jest.mock('../../../lib/supabase', () => require('../../../test/fakeSupabase').supabaseModule);
jest.mock('expo-crypto', () => ({ randomUUID: () => 'id1' }));
const mockPick = jest.fn();
const mockUpload = jest.fn();
jest.mock('../../media/pickImage', () => ({
  ...jest.requireActual('../../media/pickImage'),
  pickImageAsset: () => mockPick(),
  prepareImage: async (a: { uri: string }, px: number) => ({ uri: `${a.uri}@${px}`, width: px, height: px / 2 }),
  uploadJpeg: (...a: unknown[]) => mockUpload(...a),
}));

const t = (k: string, o: Record<string, unknown> = {}): string => i18n.t(k, o);
const asset = { uri: 'file://a.jpg', width: 3000, height: 2000 };

beforeEach(() => {
  fake.reset();
  mockPick.mockReset();
  mockUpload.mockReset();
  mockUpload.mockImplementation(async (_b: string, user: string, _uri: string, _max: number, name: string) => `${user}/${name}.jpg`);
  useAuthStore.setState({ session: { user: { id: 'u1' } } as never });
});

describe('place photo upload', () => {
  it('uploads a full photo and a thumbnail to my folder, then submits them for review', async () => {
    const { result } = await renderHookWithQuery(() => useUploadPlacePhoto('pl1'));
    await act(() => result.current.mutateAsync({ asset: asset as never, caption: '  Gün batımı  ' }));
    expect(mockUpload.mock.calls.map((c) => [c[2], c[4]])).toEqual([
      ['file://a.jpg@1600', 'id1'],
      ['file://a.jpg@400', 'id1_t'],
    ]);
    expect(fake.calls()).toContainEqual([
      'submit_place_photo',
      { p_place_id: 'pl1', p_storage_path: 'u1/id1.jpg', p_thumb_path: 'u1/id1_t.jpg', p_width: 1600, p_height: 800, p_stayed: true, p_caption: 'Gün batımı' },
    ]);
  });

  it('removes the uploaded files when the server refuses the photo', async () => {
    fake.rpcErrors.submit_place_photo = { code: '42501', message: 'no' };
    const { result } = await renderHookWithQuery(() => useUploadPlacePhoto('pl1'));
    await act(async () => {
      await expect(result.current.mutateAsync({ asset: asset as never, caption: '' })).rejects.toBeTruthy();
    });
    expect(fake.removed).toEqual([{ bucket: 'place-photos', paths: ['u1/id1.jpg', 'u1/id1_t.jpg'] }]);
  });
});

describe('place photo strip', () => {
  const row = (over: Record<string, unknown>) => ({ id: 'p1', place_id: 'pl1', status: 'approved', caption: 'Manzara', uploader_id: 'u2', thumb_path: 't1', storage_path: 'f1', created_at: '2026-12-01T00:00:00Z', ...over });

  it('marks my own photo that is waiting for review', async () => {
    fake.tables.place_photos = [row({}), row({ id: 'p2', status: 'pending', uploader_id: 'u1', caption: 'Benim' })];
    await renderWithQuery(<PlacePhotos placeId="pl1" placeName="Şelale" />);
    expect(await screen.findByLabelText('Manzara')).toBeTruthy();
    expect(screen.getByText(t('photos.pending'))).toBeTruthy();
  });

  it('says when there are no photos', async () => {
    await renderWithQuery(<PlacePhotos placeId="pl1" placeName="Şelale" />);
    expect(await screen.findByText(t('photos.none'))).toBeTruthy();
  });

  it('send needs the "I stayed here" box and a photo; then thanks the user', async () => {
    mockPick.mockResolvedValue(asset);
    await renderWithQuery(<PlacePhotos placeId="pl1" placeName="Şelale" />);
    await fireEvent.press(screen.getByText(t('photos.add')));
    expect(screen.getByText(t('photos.addTitle', { name: 'Şelale' }))).toBeTruthy();
    const send = () => fireEvent.press(screen.getByText(t('photos.send')));
    await send();
    expect(fake.called('submit_place_photo')).toBe(false);
    await fireEvent.press(screen.getByLabelText(t('photos.choose')));
    await send();
    expect(fake.called('submit_place_photo')).toBe(false);
    await fireEvent.press(screen.getByText(t('photos.stayed')));
    await send();
    expect(await screen.findByText(t('photos.sent'))).toBeTruthy();
  });

  it('explains a refused photo permission and a too-large photo', async () => {
    mockPick.mockRejectedValueOnce(new PhotoPermissionError('x')).mockResolvedValueOnce(asset);
    await renderWithQuery(<PlacePhotos placeId="pl1" placeName="Şelale" />);
    await fireEvent.press(screen.getByText(t('photos.add')));
    await fireEvent.press(screen.getByLabelText(t('photos.choose')));
    expect(await screen.findByText(t('errors.photoPermissionDenied'))).toBeTruthy();
    mockUpload.mockRejectedValue(new PhotoTooLargeError('big'));
    await fireEvent.press(screen.getByLabelText(t('photos.choose')));
    await fireEvent.press(screen.getByText(t('photos.stayed')));
    await fireEvent.press(screen.getByText(t('photos.send')));
    await waitFor(() => expect(screen.getByText(t('errors.photoTooLarge'))).toBeTruthy());
  });
});
