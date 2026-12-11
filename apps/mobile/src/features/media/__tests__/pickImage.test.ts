import { PhotoPermissionError, PhotoTooLargeError, pickImageAsset, prepareImage, uploadJpeg } from '../pickImage';

const mockResize = jest.fn();
const mockSave = jest.fn();
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => ({
      resize: (size: unknown) => mockResize(size),
      renderAsync: async () => ({ saveAsync: async (opts: unknown) => mockSave(opts) }),
    }),
  },
}));

const mockPermission = jest.fn();
const mockLaunch = jest.fn();
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: () => mockPermission(),
  launchImageLibraryAsync: (opts: unknown) => mockLaunch(opts),
}));

let mockBytes = 0;
jest.mock('expo-file-system', () => ({
  File: class {
    arrayBuffer() {
      return Promise.resolve(new ArrayBuffer(mockBytes));
    }
  },
}));

const mockUpload = jest.fn();
jest.mock('../../../lib/supabase', () => ({
  requireSupabase: () => ({ storage: { from: (bucket: string) => ({ upload: (path: string, body: ArrayBuffer, opts: unknown) => mockUpload(bucket, path, opts) }) } }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockSave.mockResolvedValue({ uri: 'file://out.jpg', width: 1, height: 1 });
  mockUpload.mockResolvedValue({ error: null });
});

describe('prepareImage', () => {
  it('shrinks the longest side of a large photo and always re-encodes as JPEG (drops EXIF / GPS)', async () => {
    await prepareImage({ uri: 'a', width: 4000, height: 3000 }, 1600);
    expect(mockResize).toHaveBeenCalledWith({ width: 1600 });
    await prepareImage({ uri: 'b', width: 3000, height: 4000 }, 1600);
    expect(mockResize).toHaveBeenLastCalledWith({ height: 1600 });
    expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ format: 'jpeg' }));
  });

  it('keeps a small photo at its size but still re-encodes it', async () => {
    await prepareImage({ uri: 'a', width: 800, height: 600 }, 1600, 0.7);
    expect(mockResize).not.toHaveBeenCalled();
    expect(mockSave).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.7 });
  });
});

describe('pickImageAsset', () => {
  it('throws a permission error when photo access is denied', async () => {
    mockPermission.mockResolvedValue({ granted: false });
    await expect(pickImageAsset()).rejects.toBeInstanceOf(PhotoPermissionError);
    expect(mockLaunch).not.toHaveBeenCalled();
  });

  it('asks the picker not to return EXIF and returns null when cancelled', async () => {
    mockPermission.mockResolvedValue({ granted: true });
    mockLaunch.mockResolvedValue({ canceled: true, assets: null });
    await expect(pickImageAsset({ squareCrop: true })).resolves.toBeNull();
    expect(mockLaunch).toHaveBeenCalledWith(expect.objectContaining({ exif: false, allowsEditing: true, aspect: [1, 1] }));
  });
});

describe('uploadJpeg', () => {
  it('rejects files over the limit without uploading', async () => {
    mockBytes = 11;
    await expect(uploadJpeg('feedback', 'u1', 'file://x.jpg', 10)).rejects.toBeInstanceOf(PhotoTooLargeError);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("uploads into the user's own folder as JPEG", async () => {
    mockBytes = 5;
    await expect(uploadJpeg('avatars', 'u1', 'file://x.jpg', 10, 'me')).resolves.toBe('u1/me.jpg');
    expect(mockUpload).toHaveBeenCalledWith('avatars', 'u1/me.jpg', { contentType: 'image/jpeg', upsert: false });
  });
});
