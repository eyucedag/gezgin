import i18n from '../../../lib/i18n';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { fake, renderHookWithQuery, renderWithQuery } from '../../../test/fakeSupabase';
import { useAuthStore } from '../../auth/authStore';
import { Composer } from '../Composer';
import { useCommentAction, useCreatePost, useDeletePost, useToggleLike } from '../api';

jest.mock('../../../lib/supabase', () => require('../../../test/fakeSupabase').supabaseModule);
jest.mock('expo-crypto', () => ({ randomUUID: () => 'id1' }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-file-system', () => ({ File: class {} }));
const mockPick = jest.fn();
const mockUpload = jest.fn();
jest.mock('../../media/pickImage', () => ({
  ...jest.requireActual('../../media/pickImage'),
  pickImageAsset: () => mockPick(),
  prepareImage: async (a: { uri: string }, px: number) => ({ uri: `${a.uri}@${px}`, width: px, height: px }),
  uploadJpeg: (...a: unknown[]) => mockUpload(...a),
}));

const t = (k: string, o: Record<string, unknown> = {}): string => i18n.t(k, o);

beforeEach(() => {
  fake.reset();
  mockPick.mockReset();
  mockUpload.mockReset();
  mockUpload.mockImplementation(async (bucket: string, user: string, _uri: string, _max: number, name: string) => `${user}/${name}.jpg`);
  useAuthStore.setState({ session: { user: { id: 'u1' } } as never });
});

describe('share box', () => {
  const open = async () => {
    await renderWithQuery(<Composer />);
    await fireEvent.press(screen.getByLabelText(t('posts.placeholder')));
  };

  it('does not share an empty post', async () => {
    await open();
    await fireEvent.press(screen.getByText(t('posts.share')));
    expect(screen.getByText(t('posts.errors.empty'))).toBeTruthy();
    expect(fake.called('create_post')).toBe(false);
  });

  it('shares text and closes again', async () => {
    await open();
    await fireEvent.changeText(screen.getByPlaceholderText(t('posts.placeholder')), '  Kaçkarlar harikaydı  ');
    await fireEvent.press(screen.getByText(t('posts.share')));
    await waitFor(() =>
      expect(fake.calls()).toContainEqual(['create_post', { p_body: 'Kaçkarlar harikaydı', p_title: undefined, p_photos: [], p_video: undefined }]),
    );
    await waitFor(() => expect(screen.queryByText(t('posts.share'))).toBeNull());
  });

  it('a blog post needs a title', async () => {
    await open();
    await fireEvent.press(screen.getByLabelText(t('posts.asBlog')));
    await fireEvent.changeText(screen.getByLabelText(t('posts.blogBody')), 'Uzun yazı');
    await fireEvent.press(screen.getByText(t('posts.share')));
    expect(screen.getByText(t('posts.errors.titleRequired'))).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(t('posts.title')), 'Karadeniz turu');
    await fireEvent.press(screen.getByText(t('posts.share')));
    await waitFor(() => expect(fake.calls()).toContainEqual(['create_post', expect.objectContaining({ p_title: 'Karadeniz turu', p_body: 'Uzun yazı' })]));
  });

  it('adds a photo, lets it be removed, and shares a photo-only post', async () => {
    mockPick.mockResolvedValue({ uri: 'file://p.jpg', width: 10, height: 10 });
    await open();
    await fireEvent.press(screen.getByLabelText(t('posts.addPhoto')));
    await fireEvent.press(screen.getByLabelText(t('posts.addPhoto')));
    await fireEvent.press(screen.getByLabelText(t('posts.removePhoto', { n: 2 })));
    expect(screen.queryByLabelText(t('posts.removePhoto', { n: 2 }))).toBeNull();
    await fireEvent.press(screen.getByText(t('posts.share')));
    await waitFor(() =>
      expect(fake.calls()).toContainEqual([
        'create_post',
        expect.objectContaining({ p_body: '', p_photos: [{ storage_path: 'u1/id1.jpg', thumb_path: 'u1/id1_t.jpg', width: 1600, height: 1600 }] }),
      ]),
    );
  });

  it('shows the server error and keeps the text', async () => {
    fake.rpcErrors.create_post = { code: '42501', message: 'restricted' };
    await open();
    await fireEvent.changeText(screen.getByPlaceholderText(t('posts.placeholder')), 'Merhaba');
    await fireEvent.press(screen.getByText(t('posts.share')));
    expect(await screen.findByText(t('errors.forbidden'))).toBeTruthy();
    expect(screen.getByDisplayValue('Merhaba')).toBeTruthy();
  });
});

describe('posts api', () => {
  it('removes uploaded photos when the post is refused', async () => {
    fake.rpcErrors.create_post = { code: '42501', message: 'no' };
    const { result } = await renderHookWithQuery(() => useCreatePost());
    await act(async () => {
      await expect(result.current.mutateAsync({ body: 'x', title: null, photos: [{ uri: 'file://p.jpg', width: 1, height: 1 }] as never })).rejects.toBeTruthy();
    });
    expect(fake.removed).toEqual([{ bucket: 'post-media', paths: ['u1/id1.jpg', 'u1/id1_t.jpg'] }]);
  });

  it('deleting a post also deletes its photo and video files from their folders', async () => {
    fake.rpcData.delete_post = ['u1/a.jpg', 'u1/a_t.jpg', 'u1/v.mp4'];
    const { result } = await renderHookWithQuery(() => useDeletePost());
    await act(() => result.current.mutateAsync('post1'));
    expect(fake.removed).toEqual([
      { bucket: 'post-media', paths: ['u1/a.jpg', 'u1/a_t.jpg'] },
      { bucket: 'post-videos', paths: ['u1/v.mp4'] },
    ]);
  });

  it('adds, edits and deletes comments and replies with trimmed text', async () => {
    const { result } = await renderHookWithQuery(() => useCommentAction());
    await act(() => result.current.mutateAsync({ kind: 'add', postId: 'p1', body: '  Güzel  ' }));
    await act(() => result.current.mutateAsync({ kind: 'add', postId: 'p1', body: 'Cevap', parentId: 'c1' }));
    await act(() => result.current.mutateAsync({ kind: 'edit', id: 'c1', body: ' Düzeltildi ' }));
    await act(() => result.current.mutateAsync({ kind: 'delete', id: 'c1' }));
    expect(fake.calls()).toEqual([
      ['add_comment', { p_post: 'p1', p_body: 'Güzel', p_parent: undefined }],
      ['add_comment', { p_post: 'p1', p_body: 'Cevap', p_parent: 'c1' }],
      ['edit_comment', { p_comment: 'c1', p_body: 'Düzeltildi' }],
      ['delete_comment', { p_comment: 'c1' }],
    ]);
  });

  it('likes posts and comments', async () => {
    const { result } = await renderHookWithQuery(() => useToggleLike());
    await act(() => result.current.mutateAsync({ postId: 'p1' }));
    await act(() => result.current.mutateAsync({ commentId: 'c1' }));
    expect(fake.calls()).toEqual([
      ['toggle_post_like', { p_post: 'p1' }],
      ['toggle_comment_like', { p_comment: 'c1' }],
    ]);
  });
});
