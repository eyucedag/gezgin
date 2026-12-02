import { profileAccents, type ProfileAccent } from '@gezgin/design-tokens';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Avatar, Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { avatarPublicUrl } from '../profile/api';
import { useProfilePeople, type ProfileView } from './api';

const accentColor = (key: string) => profileAccents[(key in profileAccents ? key : 'forest') as ProfileAccent];

/** Cover / accent band, avatar, name, @username, city · age, online status, bio, follow counts, mutual friends. */
export function ProfileHeader({ view }: { view: ProfileView }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const cover = avatarPublicUrl(view.cover_path);
  const accent = accentColor(view.accent);
  const mutual = useProfilePeople(!view.is_me && view.can_see ? view.id : undefined, 'mutual');
  const meta = [view.city, view.age !== null ? tr('profile.age', { age: view.age }) : null].filter(Boolean).join(' · ');
  const openPeople = (kind: 'followers' | 'following' | 'mutual') =>
    router.push({ pathname: '/people', params: { userId: view.id, kind, username: view.username } });

  return (
    <View style={{ gap: t.spacing.sm }}>
      {cover ? (
        <Image source={{ uri: cover }} style={{ width: '100%', height: 140, borderRadius: t.radius.card }} contentFit="cover" accessibilityIgnoresInvertColors />
      ) : (
        <View style={{ width: '100%', height: 96, borderRadius: t.radius.card, backgroundColor: accent }} />
      )}
      <View style={{ alignItems: 'center', marginTop: -56, gap: t.spacing.xxs }}>
        <View style={{ borderRadius: 52, borderWidth: 4, borderColor: accent }}>
          <Avatar uri={avatarPublicUrl(view.avatar_path)} name={view.display_name} size={96} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
          <Text variant="title" accessibilityRole="header">
            {view.display_name}
          </Text>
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
      {view.bio ? <Text>{view.bio}</Text> : null}
      {view.can_see ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: t.spacing.lg }}>
          <Pressable accessibilityRole="button" onPress={() => openPeople('followers')} style={{ minHeight: t.minTouchTarget, justifyContent: 'center' }}>
            <Text>{tr('profile.followers', { count: view.follower_count })}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => openPeople('following')} style={{ minHeight: t.minTouchTarget, justifyContent: 'center' }}>
            <Text>{tr('profile.following', { count: view.following_count })}</Text>
          </Pressable>
        </View>
      ) : null}
      {mutual.data && mutual.data.length > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => openPeople('mutual')} style={{ minHeight: t.minTouchTarget, justifyContent: 'center' }}>
          <Text tone="secondary" align="center">
            {tr(mutual.data.length > 2 ? 'profile.mutualSummaryMore' : 'profile.mutualSummary', {
              names: mutual.data.slice(0, 2).map((p) => p.display_name).join(', '),
              count: mutual.data.length - 2,
            })}
          </Text>
        </Pressable>
      ) : null}
      {!view.can_see ? (
        <View style={{ alignItems: 'center', gap: t.spacing.xxs, padding: t.spacing.md, borderRadius: t.radius.card, borderWidth: 1, borderColor: t.colors.border }}>
          <Lock size={22} color={t.colors.textSecondary} />
          <Text tone="secondary" align="center">
            {tr('profile.privateNotice')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
