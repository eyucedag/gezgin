import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type HostInstance } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { Text } from '../../components/ui';
import { localeTag } from '../../lib/i18n';
import { useTheme } from '../../theme';
import { formatDistance } from '../places/geo';
import { averageSpeedKmh, formatDuration, projectTrack } from './track';

export const CARD_W = 320;
const MAP_H = 220;

export interface SummaryData {
  title: string;
  startedAt: string;
  distanceM: number;
  movingS: number;
  ascentM?: number;
  descentM?: number;
  track: { lng: number; lat: number }[];
}

/**
 * Shareable summary of a finished journey. The track is drawn as a bare line (no map, no start / end markers),
 * so the picture does not reveal where the person lives.
 */
export function JourneySummaryCard({ data, cardRef }: { data: SummaryData; cardRef: Ref<HostInstance> }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const locale = localeTag(i18n.language);
  const line = projectTrack(data.track, CARD_W - 40, MAP_H, 16);
  const speed = averageSpeedKmh(data.distanceM, data.movingS);
  const ink = t.colors.onHeader;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(data.startedAt));
  const stat = (value: string, label: string) => (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text variant="heading" style={{ color: ink }}>{value}</Text>
      <Text variant="caption" style={{ color: t.colors.onHeaderMuted }}>{label}</Text>
    </View>
  );
  return (
    <View ref={cardRef} collapsable={false} style={{ width: CARD_W, backgroundColor: t.colors.header, borderRadius: t.radius.sheet, padding: t.spacing.lg, gap: t.spacing.md }}>
      <View style={{ gap: 2 }}>
        <Text variant="title" style={{ color: ink }} numberOfLines={2}>{data.title}</Text>
        <Text variant="caption" style={{ color: t.colors.onHeaderMuted }}>{date}</Text>
      </View>
      <View style={{ height: MAP_H, alignItems: 'center', justifyContent: 'center' }}>
        {line ? (
          <Svg width={CARD_W - 40} height={MAP_H}>
            <Polyline points={line} fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {stat(formatDistance(data.distanceM, locale), tr('journeys.card.distance'))}
        {stat(formatDuration(data.movingS, { h: tr('journeys.h'), m: tr('journeys.m') }), tr('journeys.card.time'))}
        {speed !== null ? stat(`${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(speed)} km/h`, tr('journeys.card.speed')) : null}
      </View>
      {(data.ascentM ?? 0) > 0 || (data.descentM ?? 0) > 0 ? (
        <View style={{ flexDirection: 'row' }}>
          {stat(`↑ ${new Intl.NumberFormat(locale).format(data.ascentM ?? 0)} m`, tr('journeys.card.ascent'))}
          {stat(`↓ ${new Intl.NumberFormat(locale).format(data.descentM ?? 0)} m`, tr('journeys.card.descent'))}
        </View>
      ) : null}
      <Text variant="caption" align="center" style={{ color: t.colors.onHeaderMuted }}>{tr('journeys.card.brand')}</Text>
    </View>
  );
}
