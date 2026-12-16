// @vitest-environment jsdom
import { subcategoriesOf, subcategoryBySlug } from '@gezgin/shared';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '../../lib/i18n';
import { renderPage, resetFake, rpcCalls, rpcData, rpcErrors, storageLog } from '../../test/fakeSupabase';
import { AddPlace } from '../AddPlace';
import { Places } from '../Places';

vi.mock('../../lib/supabase', () => import('../../test/fakeSupabase'));
// The map is replaced by a button that "clicks" a point.
vi.mock('../../components/PickMap', () => ({
  PickMap: ({ onPick }: { onPick: (p: { lng: number; lat: number }) => void }) => (
    <button type="button" onClick={() => onPick({ lng: 29.6377, lat: 36.2018 })}>
      harita
    </button>
  ),
}));

beforeEach(() => {
  resetFake();
  // The browser image pipeline (decode → canvas → JPEG) is not available in jsdom.
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 3200, height: 1600, close: () => undefined })));
  HTMLCanvasElement.prototype.getContext = (() => ({ drawImage: () => undefined })) as never;
  HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
    cb(new Blob(['jpeg'], { type: 'image/jpeg' }));
  };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const combos = () => screen.getAllByRole('combobox') as HTMLSelectElement[];
const photo = () => new File(['x'], 'a.jpg', { type: 'image/jpeg' });

async function fillForm(opts: { photos?: number } = {}) {
  renderPage(<AddPlace />);
  fireEvent.change(screen.getByLabelText(t('web.addPlace.pointTitle')), { target: { value: '36.2018, 29.6377' } });
  fireEvent.click(screen.getByText(t('web.addPlace.showOnMap')));
  fireEvent.change(screen.getByRole('textbox', { name: t('place.new.name') }), { target: { value: 'Kelebekler Vadisi kampı' } });
  fireEvent.change(combos()[0]!, { target: { value: subcategoryBySlug('campsite')?.category } });
  fireEvent.change(combos()[1]!, { target: { value: 'campsite' } });
  const files = Array.from({ length: opts.photos ?? 1 }, photo);
  const input = document.querySelector('input[type=file]') as HTMLInputElement;
  fireEvent.change(input, { target: { files } });
}
const submit = () => fireEvent.submit(screen.getByText(t('place.new.submit')).closest('form') as HTMLFormElement);

describe('add place (admin)', () => {
  it('reads typed coordinates, warns about nearby duplicates and publishes with resized photos', async () => {
    rpcData.find_duplicate_candidates = [{ id: 'd1', name: 'Eski kamp', distance_m: 42.4, subcategory: 'campsite' }];
    rpcData.admin_add_place = 'new-id';
    await fillForm();
    expect(screen.getByText(/36.2018/)).toBeTruthy();
    expect(await screen.findByText(/Eski kamp · 42 m/)).toBeTruthy();
    submit();
    expect(await screen.findByText(t('web.addPlace.done'))).toBeTruthy();
    const call = rpcCalls().find(([n]) => n === 'admin_add_place')?.[1] as Record<string, unknown>;
    expect(call).toMatchObject({ p_name: 'Kelebekler Vadisi kampı', p_subcategory: 'campsite', p_lng: 29.6377, p_lat: 36.2018, p_source_kind: 'site_visit', p_source_url: undefined });
    // Full size (≤1600 px) and thumbnail uploaded to the admin's folder.
    expect(call.p_photos).toEqual([{ storage_path: expect.stringMatching(/^me\/.+\.jpg$/), thumb_path: expect.stringMatching(/^me\/.+_t\.jpg$/), width: 1600, height: 800 }]);
    expect(storageLog.filter((s) => s.op === 'upload')).toHaveLength(2);
    // The form is emptied for the next place.
    expect((screen.getByRole('textbox', { name: t('place.new.name') }) as HTMLInputElement).value).toBe('');
  });

  it('needs a point and at least one photo', async () => {
    renderPage(<AddPlace />);
    submit();
    expect(screen.getByText(t('web.addPlace.needPoint'))).toBeTruthy();
    fireEvent.click(screen.getByText('harita'));
    submit();
    expect(screen.getByText(t('web.addPlace.needPhotos', { max: 5 }))).toBeTruthy();
    expect(rpcCalls().some(([n]) => n === 'admin_add_place')).toBe(false);
  });

  it('explains unreadable points and short Google links', async () => {
    renderPage(<AddPlace />);
    const input = screen.getByLabelText(t('web.addPlace.pointTitle'));
    fireEvent.change(input, { target: { value: 'Fethiye' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByText(t('web.addPlace.badPoint'))).toBeTruthy();
    fireEvent.change(input, { target: { value: 'https://maps.app.goo.gl/abc123' } });
    fireEvent.click(screen.getByText(t('web.addPlace.showOnMap')));
    expect(screen.getByText(t('web.addPlace.shortLink'))).toBeTruthy();
  });

  it('takes the place name from a Google Maps link', async () => {
    renderPage(<AddPlace />);
    fireEvent.change(screen.getByLabelText(t('web.addPlace.pointTitle')), {
      target: { value: 'https://www.google.com/maps/place/Saklıkent+Kanyonu/@36.47,29.40,15z' },
    });
    fireEvent.click(screen.getByText(t('web.addPlace.showOnMap')));
    expect((screen.getByRole('textbox', { name: t('place.new.name') }) as HTMLInputElement).value).toBe('Saklıkent Kanyonu');
  });

  it('keeps the marks the new subcategory still allows when the subcategory changes', async () => {
    await fillForm();
    const caravan = () => screen.getByLabelText(t('attributes.caravan_suitable.label')) as HTMLInputElement;
    fireEvent.click(caravan());
    expect(caravan().checked).toBe(true);
    const other = subcategoriesOf('accommodation').find((x) => x.slug !== 'campsite');
    fireEvent.change(combos()[1]!, { target: { value: other?.slug } });
    expect(caravan().checked).toBe(true);
  });
  it('shows validation messages from the shared rules', async () => {
    await fillForm();
    fireEvent.change(screen.getByRole('textbox', { name: t('place.new.name') }), { target: { value: 'K' } });
    submit();
    expect(screen.getByText(t('validation.place.nameTooShort'))).toBeTruthy();
  });

  it('removes uploaded photos when the server refuses the place', async () => {
    rpcErrors.admin_add_place = { code: '42501', message: 'no' };
    await fillForm({ photos: 2 });
    submit();
    expect(await screen.findByText('Bu işlem için yetkin yok.')).toBeTruthy();
    const removed = storageLog.filter((s) => s.op === 'remove').flatMap((s) => s.paths);
    expect(removed).toHaveLength(4);
    expect(removed).toEqual(storageLog.filter((s) => s.op === 'upload').flatMap((s) => s.paths));
  });
});

describe('places and merging', () => {
  const place = (over: Record<string, unknown> = {}) => ({
    id: '11111111-1111-4111-8111-111111111111', name: 'Şelale', subcategory: 'waterfall', status: 'published', lng: 30, lat: 37,
    reviews: 2, saves: 5, photos: 1, merged_into_id: null, ...over,
  });

  const search = async (rows: unknown[]) => {
    rpcData.admin_find_places = rows;
    renderPage(<Places />);
    fireEvent.change(screen.getByLabelText(t('web.common.search')), { target: { value: ' şelale ' } });
    fireEvent.click(screen.getByRole('button', { name: t('web.common.search') }));
    await screen.findByText('Şelale');
  };

  it('ranks places by the chosen sort even with an empty search', async () => {
    rpcData.admin_rank_places = [place({ visits: 7, rating_avg: 4.5, rating_count: 3, score: 4.1 })];
    renderPage(<Places />);
    fireEvent.change(screen.getByLabelText(t('web.places.sortLabel')), { target: { value: 'visited' } });
    await screen.findByText('Şelale');
    expect(screen.getByText(t('web.places.rankStats', { visits: 7, rating: '4.5', ratingCount: 3 }))).toBeTruthy();
    expect(rpcCalls()).toContainEqual(['admin_rank_places', { p_query: '', p_sort: 'visited' }]);
  });

  it('merges into a nearby duplicate after confirmation and shows what moved', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    rpcData.find_duplicate_candidates = [place(), { id: 'd2', name: 'Şelale (eski)', subcategory: 'waterfall', distance_m: 30 }];
    rpcData.admin_merge_place = { saved: 3, visited: 1, reviews: 2, photos: 0, route_stops: 1, messages: 0 };
    await search([place()]);
    expect(rpcCalls()).toContainEqual(['admin_find_places', { p_query: 'şelale' }]);
    fireEvent.click(screen.getByText(t('web.places.candidates')));
    // The place itself is not offered as its own duplicate: one candidate + the merge-by-id button.
    await screen.findByText(/Şelale \(eski\)/);
    expect(screen.getAllByText(t('web.places.mergeInto'))).toHaveLength(2);
    fireEvent.change(screen.getByLabelText(t('web.common.note')), { target: { value: ' aynı yer ' } });
    fireEvent.click(screen.getAllByText(t('web.places.mergeInto'))[0]!);
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_merge_place', { p_source: place().id, p_target: 'd2', p_note: 'aynı yer' }]));
    expect(await screen.findByText(t('web.places.merged', { saved: 3, visited: 1, reviews: 2, photos: 0, route_stops: 1, messages: 0 }))).toBeTruthy();
  });

  it('merging by id needs a valid id other than the place itself', async () => {
    rpcData.find_duplicate_candidates = [];
    await search([place()]);
    fireEvent.click(screen.getByText(t('web.places.candidates')));
    await screen.findByText(t('web.places.noCandidates'));
    const byId = screen.getAllByText(t('web.places.mergeInto')).at(-1) as HTMLButtonElement;
    const input = screen.getByLabelText(t('web.places.targetId'));
    fireEvent.change(input, { target: { value: 'abc' } });
    expect(byId.disabled).toBe(true);
    fireEvent.change(input, { target: { value: place().id } });
    expect(byId.disabled).toBe(true);
    fireEvent.change(input, { target: { value: '22222222-2222-4222-8222-222222222222' } });
    expect(byId.disabled).toBe(false);
  });

  it('archived places cannot be merged or edited', async () => {
    await search([place({ status: 'merged', merged_into_id: 'x1' })]);
    expect(screen.queryByText(t('web.places.candidates'))).toBeNull();
    expect(screen.queryByText(t('place.info.edit'))).toBeNull();
    expect(screen.getByText(t('web.places.mergedInto', { id: 'x1' }))).toBeTruthy();
  });

  it('edits opening hours, season and price', async () => {
    rpcData.place_detail = { opening_hours: '09-18', season_months: [6, 7], price_kind: 'paid', price_note: null, open_confirmations: 4, closed_reports: 0 };
    await search([place()]);
    fireEvent.click(screen.getByText(t('place.info.edit')));
    expect(await screen.findByText(t('web.places.checks', { open: 4, closed: 0 }))).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/Ağustos/));
    fireEvent.click(screen.getByLabelText(/Haziran/));
    fireEvent.change(screen.getAllByRole('combobox')[1]!, { target: { value: 'free' } });
    fireEvent.click(screen.getByText(t('common.save')));
    await waitFor(() =>
      expect(rpcCalls()).toContainEqual([
        'admin_set_place_info',
        { p_place_id: place().id, p_opening_hours: '09-18', p_season_months: [7, 8], p_price_kind: 'free', p_price_note: '' },
      ]),
    );
    expect(await screen.findByText(t('web.places.infoSaved'))).toBeTruthy();
  });
});
