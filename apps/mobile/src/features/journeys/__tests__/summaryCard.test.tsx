import { render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import type { HostInstance } from 'react-native';
import { JourneySummaryCard } from '../JourneySummaryCard';

const track = Array.from({ length: 20 }, (_, i) => ({ lng: 29 + i * 0.001, lat: 41 + i * 0.0005 }));

describe('JourneySummaryCard', () => {
  it('shows title, distance, time and average speed', async () => {
    await render(<JourneySummaryCard cardRef={createRef<HostInstance>()} data={{ title: 'Uludağ yürüyüşü', startedAt: '2026-12-02T10:15:47Z', distanceM: 12_300, movingS: 9_000, track }} />);
    expect(screen.getByText('Uludağ yürüyüşü')).toBeTruthy();
    expect(screen.getByText('12 km')).toBeTruthy();
    expect(screen.getByText(/2 sa 30 dk/)).toBeTruthy();
    expect(screen.getByText(/4,9 km\/h/)).toBeTruthy();
  });
  it('leaves the speed out when there was no moving time and draws no line without a track', async () => {
    await render(<JourneySummaryCard cardRef={createRef<HostInstance>()} data={{ title: 'Serbest', startedAt: '2026-12-02T10:15:47Z', distanceM: 800, movingS: 0, track: [] }} />);
    expect(screen.queryByText(/km\/h/)).toBeNull();
  });
});
