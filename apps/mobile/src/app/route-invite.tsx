import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Avatar, Button, EmptyState, ErrorState, InlineMessage, LoadingState, Screen, Text } from '../components/ui';
import { avatarPublicUrl } from '../features/profile/api';
import { useRouteMemberActions, useRoutePeople } from '../features/routes/members';
import { useMutualFollowers } from '../features/sharing/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';
import { Users } from 'lucide-react-native';

/** Owner: invite mutual followers to plan the route together. */
export default function RouteInvite() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const mutual = useMutualFollowers();
  const people = useRoutePeople(id);
  const { invite } = useRouteMemberActions(id);
  if (mutual.isPending) return <LoadingState />;
  if (mutual.isError) return <ErrorState messageKey={errorKey(mutual.error)} onRetry={() => void mutual.refetch()} />;
  const role = new Map((people.data ?? []).map((p) => [p.user_id, p.role]));
  return (
    <Screen>
      <Text tone="secondary">{tr('routes.people.inviteIntro')}</Text>
      {mutual.data.length === 0 ? <EmptyState icon={Users} title={tr('routes.people.noMutualTitle')} body={tr('routes.people.noMutualBody')} /> : null}
      {mutual.data.map((p) => {
        const r = role.get(p.id);
        return (
          <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 52 }}>
            <Avatar uri={avatarPublicUrl(p.avatar_path)} name={p.display_name} size={40} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {p.display_name}
              </Text>
              <Text variant="caption" tone="secondary">
                @{p.username}
              </Text>
            </View>
            {r ? (
              <Text variant="caption" tone="secondary">
                {tr(`routes.people.roles.${r}`)}
              </Text>
            ) : (
              <Button label={tr('routes.people.inviteOne')} fullWidth={false} loading={invite.isPending && invite.variables === p.id} onPress={() => invite.mutate(p.id)} />
            )}
          </View>
        );
      })}
      {invite.error ? <InlineMessage tone="danger" text={tr(errorKey(invite.error))} /> : null}
    </Screen>
  );
}
