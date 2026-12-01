import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Avatar, Button, ErrorState, LoadingState, Screen, Text } from '../../components/ui';
import { useIsAdmin } from '../../features/places/api';
import { avatarPublicUrl, useMyProfile } from '../../features/profile/api';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

function TagList({ title, items }: { title: string; items: string[] }) {
  const t = useTheme();
  if (items.length === 0) return null;
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {items.map((label) => (
          <View
            key={label}
            style={{ borderRadius: t.radius.chip, borderWidth: 1, borderColor: t.colors.border, paddingHorizontal: t.spacing.sm, paddingVertical: t.spacing.xxs }}
          >
            <Text variant="caption">{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function ProfileTab() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const profile = useMyProfile();
  const isAdmin = useIsAdmin();
  if (profile.isPending) return <LoadingState />;
  if (profile.isError || !profile.data) return <ErrorState messageKey={errorKey(profile.error)} onRetry={() => void profile.refetch()} />;
  const p = profile.data;
  const joined = new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { month: 'long', year: 'numeric' }).format(
    new Date(p.created_at),
  );
  return (
    <Screen edges={[]}>
      <View style={{ alignItems: 'center', gap: t.spacing.xs, paddingTop: t.spacing.md }}>
        <Avatar uri={avatarPublicUrl(p.avatar_path)} name={p.display_name} size={96} />
        <Text variant="title" accessibilityRole="header">
          {p.display_name}
        </Text>
        <Text tone="secondary">@{p.username}</Text>
        <Text variant="caption" tone="secondary">
          {tr('profile.joined', { date: joined })}
        </Text>
      </View>
      <Text tone={p.bio ? 'primary' : 'secondary'}>{p.bio || tr('profile.noBio')}</Text>
      <TagList title={tr('profile.fields.travelStyles')} items={p.travel_styles.map((s) => tr(`travelStyles.${s}`))} />
      <TagList title={tr('profile.fields.languages')} items={p.languages.map((s) => tr(`languages.${s}`))} />
      <TagList title={tr('profile.fields.interests')} items={p.interests.map((s) => tr(`interests.${s}`))} />
      <View style={{ gap: t.spacing.sm, marginTop: t.spacing.sm }}>
        <Button label={tr('profile.editButton')} variant="secondary" onPress={() => router.push('/profile-edit')} />
        <Button label={tr('myPlaces.saved')} variant="secondary" onPress={() => router.push({ pathname: '/my-places', params: { kind: 'saved' } })} />
        <Button label={tr('myPlaces.visited')} variant="secondary" onPress={() => router.push({ pathname: '/my-places', params: { kind: 'visited' } })} />
        <Button label={tr('profile.submissionsButton')} variant="secondary" onPress={() => router.push('/submissions')} />
        {isAdmin ? <Button label={tr('profile.adminButton')} onPress={() => router.push('/admin')} /> : null}
      </View>
    </Screen>
  );
}
