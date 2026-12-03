import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, MoreMenu, Screen, Text } from '../../components/ui';
import { useConversationWith, useMessagePermission } from '../../features/messages/api';
import { useProfileView, useSocialAction, type ProfileView } from '../../features/social/api';
import { ProfileHeader } from '../../features/social/ProfileHeader';
import { ProfileTabs } from '../../features/social/ProfileTabs';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/** Someone's profile as the viewer may see it (their own profile shows edit instead of follow). */
export default function UserProfile() {
  const { t: tr } = useTranslation();
  const { username } = useLocalSearchParams<{ username: string }>();
  const view = useProfileView(username);
  if (view.isPending) return <LoadingState />;
  if (view.isError) return <ErrorState messageKey={errorKey(view.error)} onRetry={() => void view.refetch()} />;
  if (!view.data)
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <InlineMessage tone="secondary" text={tr('profile.notFound')} />
      </Screen>
    );
  return (
    <Screen>
      <Stack.Screen options={{ title: `@${view.data.username}` }} />
      <ProfileHeader view={view.data} />
      <Actions view={view.data} />
      <ProfileTabs view={view.data} />
    </Screen>
  );
}

function Actions({ view }: { view: ProfileView }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const act = useSocialAction();
  if (view.is_me) return <Button label={tr('profile.editButton')} variant="secondary" onPress={() => router.push('/profile-edit')} />;
  if (view.blocked_by_me)
    return (
      <View style={{ gap: t.spacing.sm }}>
        <InlineMessage tone="secondary" text={tr('profile.youBlocked')} />
        <Button label={tr('profile.unblock')} variant="secondary" loading={act.isPending} onPress={() => act.mutate({ kind: 'unblock', userId: view.id })} />
      </View>
    );
  const followLabel =
    view.follow_status === 'accepted'
      ? tr('profile.unfollow')
      : view.follow_status === 'pending'
        ? tr('profile.requested')
        : view.is_private
          ? tr('profile.requestFollow')
          : view.follows_me
            ? tr('profile.followBack')
            : tr('profile.follow');
  const confirmBlock = () =>
    Alert.alert(tr('profile.blockConfirmTitle', { name: view.display_name }), tr('profile.blockConfirmBody'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('profile.block'), style: 'destructive', onPress: () => act.mutate({ kind: 'block', userId: view.id }) },
    ]);
  const confirmUnfollow = () => {
    const pending = view.follow_status === 'pending';
    Alert.alert(
      pending ? tr('profile.cancelRequestConfirm') : tr('profile.unfollowConfirmTitle', { name: view.display_name }),
      !pending && view.is_private ? tr('profile.unfollowConfirmPrivate') : undefined,
      [
        { text: tr('common.cancel'), style: 'cancel' },
        {
          text: pending ? tr('profile.cancelRequest') : tr('profile.unfollow'),
          style: 'destructive',
          onPress: () => act.mutate({ kind: 'unfollow', userId: view.id }),
        },
      ],
    );
  };
  return (
    <View style={{ gap: t.spacing.sm }}>
      {act.error ? <InlineMessage tone="danger" text={tr(errorKey(act.error))} /> : null}
      <Stack.Screen options={{ headerRight: () => (
            <MoreMenu
              actions={[
                { label: tr('report.action'), run: () => router.push({ pathname: '/report', params: { kind: 'user', id: view.id, name: view.display_name } }) },
                { label: tr('profile.block'), destructive: true, run: confirmBlock },
              ]}
            />
          ), }} />
      <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
        <View style={{ flex: 1 }}>
          <Button
            label={followLabel}
            variant={view.follow_status ? 'secondary' : 'primary'}
            loading={act.isPending}
            onPress={() => (view.follow_status ? confirmUnfollow() : act.mutate({ kind: 'follow', userId: view.id }))}
          />
        </View>
        <MessageButton view={view} />
      </View>
      {view.follows_me ? (
        <Text variant="caption" tone="secondary" align="center">
          {tr('profile.followsYou')}
        </Text>
      ) : null}
    </View>
  );
}

/** "Mesaj gönder": opens the existing chat, or a new one (direct or as a request) when the server allows it. */
function MessageButton({ view }: { view: ProfileView }) {
  const { t: tr } = useTranslation();
  const permission = useMessagePermission(view.id);
  const existing = useConversationWith(view.id);
  const can = permission.data === 'direct' || permission.data === 'request' || permission.data === 'waiting';
  if (!existing.data && !can) return null;
  return (
    <View style={{ flex: 1 }}>
    <Button
      label={tr('chat.messageButton')}
      variant="secondary"
      onPress={() =>
        existing.data
          ? router.push({ pathname: '/chat/[id]', params: { id: existing.data } })
          : router.push({ pathname: '/chat/[id]', params: { id: 'new', user: view.id, name: view.display_name } })
      }
    />
    </View>
  );
}
