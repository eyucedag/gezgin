import '../../../lib/i18n';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { CustomSkillsField } from '../../profile/CustomSkillsField';
import { SkillCards } from '../../social/SkillCards';
import { TravelStatsView } from '../TravelStatsView';
import { TURKEY_PROVINCES } from '../turkeyProvinces.generated';

const mockStats = { data: null as unknown, isPending: false, isError: false, error: null };
jest.mock('../../social/api', () => ({ useTravelStats: () => mockStats }));
jest.mock('../../badges/api', () => ({ useBadgeMetrics: () => ({ data: null }) }));

function Field() {
  const [v, setV] = useState<string[]>(['Arıcılık']);
  return <CustomSkillsField value={v} onChange={setV} />;
}

describe('skills', () => {
  it('shows list and free-text skills as cards with the self-declared note', async () => {
    await render(<SkillCards skills={{ skills: ['first_aid', 'diving'], custom_skills: ['Arıcılık'] }} />);
    expect(screen.getByText('İlk yardım')).toBeTruthy();
    expect(screen.getByText('Dalış')).toBeTruthy();
    expect(screen.getByText('Arıcılık')).toBeTruthy();
    expect(screen.getByText(/kendi beyanıdır/)).toBeTruthy();
  });

  it('free-text skills: rejects duplicates (Turkish case-insensitive) and too short, adds valid ones, removes on tap', async () => {
    await render(<Field />);
    const input = screen.getByLabelText(/Listede olmayan/);
    await fireEvent.changeText(input, 'ARICILIK');
    await fireEvent.press(screen.getByText('Ekle'));
    expect(screen.getByText('Bu beceri zaten ekli.')).toBeTruthy();
    await fireEvent.changeText(input, 'a');
    await fireEvent.press(screen.getByText('Ekle'));
    expect(screen.getByText('Beceri en az 2 karakter olmalı.')).toBeTruthy();
    await fireEvent.changeText(input, 'Çadır  dikme');
    await fireEvent.press(screen.getByText('Ekle'));
    expect(screen.getByText('Çadır dikme')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Arıcılık becerisini kaldır'));
    expect(screen.queryByText('Arıcılık')).toBeNull();
  });
});

describe('travel statistics', () => {
  it('generated map has all 81 provinces with unique codes', () => {
    expect(TURKEY_PROVINCES).toHaveLength(81);
    expect(new Set(TURKEY_PROVINCES.map((p) => p.code)).size).toBe(81);
  });

  it('shows counts, lists and the hidden note on my own profile', async () => {
    mockStats.data = {
      place_count: 4,
      countries: [{ code: 'FRA', name: 'Fransa' }, { code: 'TUR', name: 'Türkiye' }],
      provinces: [{ code: 'TR-06', name: 'Ankara' }, { code: 'TR-34', name: 'İstanbul' }],
    };
    await render(<TravelStatsView userId="u" isMe hiddenForOthers />);
    expect(screen.getByText('Gezilen iller (2/81)')).toBeTruthy();
    expect(screen.getByText('Fransa')).toBeTruthy();
    expect(screen.getByText('İstanbul')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByLabelText('Türkiye haritası: 2 il gezildi')).toBeTruthy();
    expect(screen.getByText(/ayarlardan gizledin/)).toBeTruthy();
  });
});
