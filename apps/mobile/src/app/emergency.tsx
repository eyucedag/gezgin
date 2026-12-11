import { localeTag } from '../lib/i18n';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { Phone } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Pressable, View } from 'react-native';
import { Button, InlineMessage, Screen, Text, cardShadow } from '../components/ui';
import { dialable, mapsLink, smsUrl, useEmergencyContacts } from '../features/emergency/contacts';
import { useTheme } from '../theme';

// Verified 2026-12-01: 112 is the single emergency number in all 81 provinces (https://www.112.gov.tr/hakkimizda).
const EMERGENCY_NUMBER = '112';

/**
 * Emergency shortcut. Everything here is bundled with the app, so it works offline; the coordinates come from
 * GPS (no network needed) and are only shown on this screen, never sent anywhere.
 */
export default function Emergency() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const [coords, setCoords] = useState<{ lat: number; lng: number; acc: number | null } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted) return;
      const pos = (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
      if (!cancelled) setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy ?? null });
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  const contacts = useEmergencyContacts((s) => s.contacts);
  const sms = (phone: string) => {
    const body = coords
      ? tr('emergencyContacts.smsWithLocation', { lat: coords.lat.toFixed(5), lng: coords.lng.toFixed(5), link: mapsLink(coords.lat, coords.lng) })
      : tr('emergencyContacts.smsNoLocation');
    void Linking.openURL(smsUrl(phone, body, Platform.OS));
  };
  const fmt = new Intl.NumberFormat(localeTag(i18n.language), { minimumFractionDigits: 5, maximumFractionDigits: 5 });

  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('emergency.call', { number: EMERGENCY_NUMBER })}
        onPress={() => void Linking.openURL(`tel:${EMERGENCY_NUMBER}`)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: t.spacing.sm,
          minHeight: 88,
          borderRadius: t.radius.card,
          backgroundColor: t.colors.danger,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Phone size={32} color={t.colors.onDanger} />
        <Text variant="title" style={{ color: t.colors.onDanger }}>
          {tr('emergency.call', { number: EMERGENCY_NUMBER })}
        </Text>
      </Pressable>
      <Text>{tr('emergency.about')}</Text>

      <View style={{ gap: t.spacing.xxs, padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}>
        <Text variant="label" tone="secondary">
          {tr('emergency.myLocation')}
        </Text>
        {coords ? (
          <>
            <Text variant="title" selectable>
              {fmt.format(coords.lat)}, {fmt.format(coords.lng)}
            </Text>
            <Text variant="caption" tone="secondary">
              {tr('emergency.locationHint')}
            </Text>
          </>
        ) : (
          <Text tone="secondary">{tr('emergency.noLocation')}</Text>
        )}
      </View>

      <View style={{ gap: t.spacing.xs }}>
        <Text variant="heading">{tr('emergencyContacts.title')}</Text>
        {contacts.length === 0 ? <Text tone="secondary">{tr('emergencyContacts.empty')}</Text> : null}
        {contacts.map((c) => (
          <View
            key={c.id}
            style={{ gap: t.spacing.xs, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}
          >
            <Text variant="bodyStrong" numberOfLines={1}>
              {c.relation ? `${c.name} (${c.relation})` : c.name}
            </Text>
            <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
              <View style={{ flex: 1 }}>
                <Button label={tr('emergencyContacts.call')} onPress={() => void Linking.openURL(`tel:${dialable(c.phone)}`)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label={tr('emergencyContacts.sendLocation')} variant="secondary" onPress={() => sms(c.phone)} />
              </View>
            </View>
          </View>
        ))}
        <Button label={tr(contacts.length ? 'emergencyContacts.manage' : 'emergencyContacts.add')} variant="ghost" onPress={() => router.push('/emergency-contacts')} />
      </View>

      <Button label={tr('emergency.sosLight')} variant="secondary" onPress={() => router.push('/sos-light')} />
      <InlineMessage tone="secondary" text={tr('emergency.disclaimer')} />
    </Screen>
  );
}
