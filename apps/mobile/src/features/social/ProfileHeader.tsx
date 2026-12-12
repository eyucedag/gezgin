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

/** Compact header: thin cover band, avatar beside name / @username · city · age / follow counts, then bio, links, mutual friends. */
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

  const handleLine = [`@${view.username}`, meta].filter(Boolean).join(' · ');
  return (
    <View style={{ gap: t.spacing.sm }}>
      {cover ? (
        <Image source={{ uri: cover }} style={{ width: '100%', height: 72, borderRadius: t.radius.card }} contentFit="cover" accessibilityIgnoresInvertColors />
      ) : (
        <View style={{ width: '100%', height: 72, borderRadius: t.radius.card, backgroundColor: accent, overflow: 'hidden' }}>
          {/* Decorative mountains and sun over the profile colour (no cover photo). */}
          <Svg width="100%" height="100%" viewBox="0 0 400 72" preserveAspectRatio="xMidYMax slice" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Circle cx={330} cy={24} r={11} fill="#FFFFFF" opacity={0.35} />
            <Path d="M0 72 L70 30 L120 54 L190 16 L270 60 L330 38 L400 64 L400 72 Z" fill="#FFFFFF" opacity={0.16} />
            <Path d="M0 72 L50 52 L110 66 L170 44 L240 69 L300 54 L400 72 Z" fill="#FFFFFF" opacity={0.22} />
          </Svg>
        </View>
      )}
      {/* The avatar overlaps the cover by 28 px (-40 margin minus the 12 px gap); the text starts below the cover edge (xl = 32 px) so it never sits on the cover. */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: t.spacing.sm, marginTop: -40, paddingHorizontal: t.spacing.xs }}>
        <View style={{ borderRadius: 40, borderWidth: 3, borderColor: accent }}>
          <Avatar uri={avatarPublicUrl(view.avatar_path)} name={view.display_name} size={74} />
        </View>
        <View style={{ flex: 1, gap: 2, paddingTop: t.spacing.xl }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs }}>
            <Text variant="heading" accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1 }}>
              {view.display_name}
            </Text>
            {extras.data?.isVerified ? (
              <Pressable accessibilityRole="button" accessibilityLabel={tr('profileVerify.badge')} hitSlop={8} onPress={() => (view.is_me ? router.push('/verification') : undefined)} disabled={!view.is_me}>
                <BadgeCheck size={18} color={t.colors.success} />
              </Pressable>
            ) : null}
            {view.is_private ? <Lock size={14} color={t.colors.textSecondary} accessibilityLabel={tr('profile.private')} /> : null}
            {!view.is_me && view.online !== null ? (
              <View
                accessible
                accessibilityLabel={view.online ? tr('profile.online') : tr('profile.offline')}
                style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: view.online ? t.colors.success : t.colors.border }}
              />
            ) : null}
          </View>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {handleLine}
          </Text>
          {view.can_see ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
              <CountLink value={view.follower_count} labelKey="profile.counts.followers" onPress={() => openPeople('followers')} />
              <Text variant="caption" tone="secondary">·</Text>
              <CountLink value={view.following_count} labelKey="profile.counts.following" onPress={() => openPeople('following')} />
            </View>
          ) : null}
        </View>
      </View>
      {/* Minimal "about": two lines (tap for all); travel styles live in the profile tabs. */}
      {view.bio ? (
        <Pressable accessibilityRole="button" accessibilityHint={tr('profile.bioMore')} onPress={() => setBioOpen((v) => !v)}>
          <Text numberOfLines={bioOpen ? undefined : 2}>
            {view.bio}
          </Text>
        </Pressable>
      ) : view.is_me ? (
        <Pressable accessibilityRole="link" onPress={() => router.push('/profile-edit')} hitSlop={6}>
          <Text variant="caption" tone="brand">
            {tr('profile.bioAdd')}
          </Text>
        </Pressable>
      ) : null}
      {links.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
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
      {mutual.data && mutual.data.length > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => openPeople('mutual')} hitSlop={8} style={{ minHeight: 28, justifyContent: 'center' }}>
          <Text variant="caption" tone="secondary">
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

/** Inline "12 takipçi" link that opens the people list. */
function CountLink({ value, labelKey, onPress }: { value: number; labelKey: string; onPress: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      <Text variant="caption" style={{ color: t.colors.primary, fontFamily: t.fontFamily.semibold }}>
        {tr(labelKey, { count: value })}
      </Text>
    </Pressable>
  );
}
