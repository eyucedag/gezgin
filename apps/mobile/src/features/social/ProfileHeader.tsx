import { isTravelStyleChoice } from '@gezgin/shared';
import { useState } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { profileAccents, type ProfileAccent } from '@gezgin/design-tokens';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { BadgeCheck, Lock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, View } from 'react-native';
import { Avatar, Text, cardShadow } from '../../components/ui';
import { useTheme } from '../../theme';
import { avatarPublicUrl } from '../profile/api';
import { useProfileExtras } from '../profile/extras';
import { LINK_ICON } from '../profile/linkIcons';
import { useProfilePeople, type ProfileView } from './api';

const accentColor = (key: string) => profileAccents[(key in profileAccents ? key : 'forest') as ProfileAccent];

/** Cover / accent band, avatar, name, @username, city · age, online status, bio, follow counts, mutual friends. */
export function ProfileHeader({ view }: { view: ProfileView }) {
  const [bioOpen, setBioOpen] = useState(false);
  const t = useTheme();
  const { t: tr } = useTranslation();
  const cover = avatarPublicUrl(view.cover_path);
  const accent = accentColor(view.accent);
  const extras = useProfileExtras(view.id);
  const links = extras.data?.links ?? [];
  const mutual = useProfilePeople(!view.is_me && view.can_see ? view.id : undefined, 'mutual');
  const meta = [view.city, view.age !== null ? tr('profile.age', { age: view.age }) : null].filter(Boolean).join(' · ');
  const openPeople = (kind: 'followers' | 'following' | 'mutual') =>
    router.push({ pathname: '/people', params: { userId: view.id, kind, username: view.username } });

  return (
    <View style={{ gap: t.spacing.sm }}>
      {cover ? (
        <Image source={{ uri: cover }} style={{ width: '100%', height: 140, borderRadius: t.radius.card }} contentFit="cover" accessibilityIgnoresInvertColors />
      ) : (
        <View style={{ width: '100%', height: 96, borderRadius: t.radius.card, backgroundColor: accent, overflow: 'hidden' }}>
          {/* Decorative mountains and sun over the profile colour (no cover photo). */}
          <Svg width="100%" height="100%" viewBox="0 0 400 96" preserveAspectRatio="xMidYMax slice" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Circle cx={330} cy={30} r={14} fill="#FFFFFF" opacity={0.35} />
            <Path d="M0 96 L70 40 L120 72 L190 22 L270 80 L330 50 L400 86 L400 96 Z" fill="#FFFFFF" opacity={0.16} />
            <Path d="M0 96 L50 70 L110 88 L170 58 L240 92 L300 72 L400 96 Z" fill="#FFFFFF" opacity={0.22} />
          </Svg>
        </View>
      )}
      <View style={{ alignItems: 'center', marginTop: -56, gap: t.spacing.xxs }}>
        <View style={{ borderRadius: 52, borderWidth: 4, borderColor: accent }}>
          <Avatar uri={avatarPublicUrl(view.avatar_path)} name={view.display_name} size={96} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
          <Text variant="title" accessibilityRole="header">
            {view.display_name}
          </Text>
          {extras.data?.isVerified ? (
            <Pressable accessibilityRole="button" accessibilityLabel={tr('profileVerify.badge')} hitSlop={8} onPress={() => (view.is_me ? router.push('/verification') : undefined)} disabled={!view.is_me}>
              <BadgeCheck size={20} color={t.colors.success} />
            </Pressable>
          ) : null}
          {view.is_private ? <Lock size={16} color={t.colors.textSecondary} accessibilityLabel={tr('profile.private')} /> : null}
        </View>
        <Text tone="secondary">@{view.username}</Text>
        {!view.is_me && view.online !== null ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: view.online ? t.colors.success : t.colors.border }} />
            <Text variant="caption" tone="secondary">
              {view.online ? tr('profile.online') : tr('profile.offline')}
            </Text>
          </View>
        ) : null}
        {meta ? <Text tone="secondary">{meta}</Text> : null}
      </View>
      {/* Minimal "about": two centred lines (tap for all), travel styles in one line. */}
      {view.bio ? (
        <Pressable accessibilityRole="button" accessibilityHint={tr('profile.bioMore')} onPress={() => setBioOpen((v) => !v)}>
          <Text align="center" numberOfLines={bioOpen ? undefined : 2}>
            {view.bio}
          </Text>
        </Pressable>
      ) : view.is_me ? (
        <Pressable accessibilityRole="link" onPress={() => router.push('/profile-edit')} hitSlop={6}>
          <Text variant="caption" tone="brand" align="center">
            {tr('profile.bioAdd')}
          </Text>
        </Pressable>
      ) : null}
      {(view.travel_styles ?? []).filter(isTravelStyleChoice).length > 0 ? (
        <Text variant="caption" tone="secondary" align="center" numberOfLines={1}>
          {(view.travel_styles ?? []).filter(isTravelStyleChoice).map((s) => tr(`travelStyles.${s}`)).join(' · ')}
        </Text>
      ) : null}
      {links.length > 0 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: t.spacing.sm }}>
          {links.map((l, i) => {
            const Icon = LINK_ICON[l.kind];
            return (
              <Pressable
                key={`${l.kind}-${i}`}
                accessibilityRole="link"
                accessibilityLabel={tr('profileLinks.open', { kind: tr(`profileLinks.kinds.${l.kind}`) })}
                accessibilityHint={l.url}
                hitSlop={4}
                onPress={() => void Linking.openURL(l.url)}
                style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.primarySoft, opacity: pressed ? 0.6 : 1 })}
              >
                <Icon size={18} color={t.colors.primary} />
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {view.can_see ? (
        <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
          <CountTile value={view.follower_count} label={tr('profile.lists.followers')} onPress={() => openPeople('followers')} />
          <CountTile value={view.following_count} label={tr('profile.lists.following')} onPress={() => openPeople('following')} />
        </View>
      ) : null}
      {mutual.data && mutual.data.length > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => openPeople('mutual')} hitSlop={8} style={{ minHeight: 28, justifyContent: 'center' }}>
          <Text tone="secondary" align="center">
            {tr(mutual.data.length > 2 ? 'profile.mutualSummaryMore' : 'profile.mutualSummary', {
              names: mutual.data.slice(0, 2).map((p) => p.display_name).join(', '),
              count: mutual.data.length - 2,
            })}
          </Text>
        </Pressable>
      ) : null}
      {!view.can_see ? (
        <View style={{ alignItems: 'center', gap: t.spacing.xxs, padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}>
          <Lock size={22} color={t.colors.textSecondary} />
          <Text tone="secondary" align="center">
            {tr('profile.privateNotice')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Tappable count tile (big number, small label) that opens the people list. */
function CountTile({ value, label, onPress }: { value: number; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: 'center',
        paddingVertical: t.spacing.xs,
        borderRadius: t.radius.card,
        backgroundColor: t.colors.primarySoft,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text variant="heading" style={{ color: t.colors.primary }}>
        {String(value)}
      </Text>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </Pressable>
  );
}
