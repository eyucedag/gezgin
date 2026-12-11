import { localeTag } from '../../lib/i18n';
import * as Location from 'expo-location';
import { Barometer } from 'expo-sensors';
import { Navigation2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { barometricAltitude, cardinalKey } from './weather';
import { useNumberFormat } from './WeatherSummary';
import { localDay, useDailyPeak } from './dailyPeak';

/** GPS altitude, plus barometric altitude when the phone has a pressure sensor (calibrated with forecast sea-level pressure if known). */
export function AltitudeAndPressure({ seaLevelHpa }: { seaLevelHpa: number | null }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const n0 = useNumberFormat(0);
  const n1 = useNumberFormat(1);
  const [gps, setGps] = useState<{ alt: number | null; acc: number | null } | null>(null);
  const [baro, setBaro] = useState<'checking' | 'none' | number>('checking');
  const peak = useDailyPeak((s) => s.peak);
  const todayPeak = peak && peak.day === localDay(new Date()) ? peak : null;
  const clock = new Intl.DateTimeFormat(localeTag(), { hour: '2-digit', minute: '2-digit' });

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    void useDailyPeak.getState().load();
    void Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 5 }, (p) => {
      setGps({ alt: p.coords.altitude, acc: p.coords.altitudeAccuracy });
      useDailyPeak.getState().record({ altitude: p.coords.altitude, accuracy: p.coords.altitudeAccuracy, at: p.timestamp, lng: p.coords.longitude, lat: p.coords.latitude });
    })
      .then((s) => {
        if (cancelled) s.remove();
        else sub = s;
      })
      .catch(() => setGps({ alt: null, acc: null }));
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  useEffect(() => {
    let sub: { remove: () => void } | null = null;
    let cancelled = false;
    void Barometer.isAvailableAsync()
      .then((ok) => {
        if (cancelled) return;
        if (!ok) {
          setBaro('none');
          return;
        }
        Barometer.setUpdateInterval(1000);
        sub = Barometer.addListener(({ pressure }) => setBaro(pressure));
      })
      .catch(() => setBaro('none'));
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  return (
    <View style={{ gap: t.spacing.xs }}>
      <Row label={tr('tools.gpsAltitude')} value={gps?.alt != null ? tr('tools.meters', { value: n0.format(gps.alt) }) : '…'} />
      {gps?.acc != null ? <Text variant="caption" tone="secondary">{tr('tools.accuracy', { value: n0.format(gps.acc) })}</Text> : null}
      {baro === 'none' ? (
        <Text variant="caption" tone="secondary">
          {tr('tools.noBarometer')}
        </Text>
      ) : baro === 'checking' ? null : (
        <>
          <Row label={tr('tools.pressure')} value={tr('tools.hpa', { value: n1.format(baro) })} />
          <Row label={tr('tools.baroAltitude')} value={tr('tools.meters', { value: n0.format(barometricAltitude(baro, seaLevelHpa ?? undefined)) })} />
          <Text variant="caption" tone="secondary">
            {tr(seaLevelHpa ? 'tools.baroCalibrated' : 'tools.baroUncalibrated')}
          </Text>
        </>
      )}
      <View style={{ height: 1, backgroundColor: t.colors.border, marginVertical: t.spacing.xs }} />
      <Row
        label={tr('tools.todayPeak')}
        value={todayPeak ? `${tr('tools.meters', { value: n0.format(todayPeak.altitude) })} · ${clock.format(new Date(todayPeak.at))}` : '—'}
      />
      <Text variant="caption" tone="secondary">
        {tr('tools.todayPeakNote')}
      </Text>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: t.spacing.md }}>
      <Text tone="secondary">{label}</Text>
      <Text variant="bodyStrong">{value}</Text>
    </View>
  );
}

/** Compass from the OS heading (true north when available). */
export function Compass() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const n0 = useNumberFormat(0);
  const [heading, setHeading] = useState<{ deg: number; accuracy: number } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    void Location.watchHeadingAsync((h) => setHeading({ deg: h.trueHeading >= 0 ? h.trueHeading : h.magHeading, accuracy: h.accuracy }))
      .then((s) => {
        if (cancelled) s.remove();
        else sub = s;
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);
  if (failed) return <Text tone="secondary">{tr('tools.noCompass')}</Text>;
  const deg = heading?.deg ?? 0;
  return (
    <View style={{ alignItems: 'center', gap: t.spacing.xs }}>
      <View
        accessible
        accessibilityLabel={heading ? tr('tools.headingA11y', { deg: n0.format(deg), dir: tr(`tools.cardinal.${cardinalKey(deg)}`) }) : tr('common.loading')}
        style={{ width: 160, height: 160, borderRadius: 80, borderWidth: 2, borderColor: t.colors.border, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text variant="label" tone="danger" style={{ position: 'absolute', top: 6 }}>
          {tr('tools.cardinal.N')}
        </Text>
        {/* The arrow points to north: rotate opposite to the device heading. */}
        <View style={{ transform: [{ rotate: `${-deg}deg` }] }}>
          <Navigation2 size={64} color={t.colors.danger} fill={t.colors.danger} />
        </View>
      </View>
      <Text variant="title">{heading ? `${n0.format(deg)}° ${tr(`tools.cardinal.${cardinalKey(deg)}`)}` : '…'}</Text>
      {heading && heading.accuracy < 2 ? (
        <Text variant="caption" tone="secondary">
          {tr('tools.calibrate')}
        </Text>
      ) : null}
    </View>
  );
}
