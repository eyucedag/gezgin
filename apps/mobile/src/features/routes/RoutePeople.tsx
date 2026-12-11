import { router } from 'expo-router';
import { Crown, Users, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, View } from 'react-native';
import { Avatar, Button, CollapsibleSection, InlineMessage, Text } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { avatarPublicUrl } from '../profile/api';
import { useRouteConversation } from '../messages/api';
import { useRouteMemberActions, useRoutePeople, useTransferRouteOwner } from './members';

/** Who plans this route: owner, members and pending invites. The owner invites / removes; a member can leave. */
export function RoutePeople({ routeId, isOwner, me }: { routeId: string; isOwner: boolean; me: string | undefined }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const people = useRoutePeople(routeId);
  const { remove } = useRouteMemberActions(routeId);
  const transfer = useTransferRouteOwner(routeId);
  const chat = useRouteConversation(routeId);
  const list = people.data ?? [];
  const confirmTransfer = (userId: string, name: string) =>
    Alert.alert(tr('routes.people.transferTitle', { name }), tr('routes.people.transferBody'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('routes.transferOwner'), onPress: () => transfer.mutate(userId, { onSuccess: () => router.back() }) },
    ]);
  const leave = () =>
    Alert.alert(tr('routes.people.leaveTitle'), tr('routes.people.leaveBody'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('routes.people.leave'), style: 'destructive', onPress: () => me && remove.mutate(me, { onSuccess: () => router.back() }) },
    ]);
  return (
    <CollapsibleSection
      icon={Users}
      title={tr('routes.people.title')}
      tint={1}
      defaultOpen={false}
      summary={list.length > 0 ? tr('routes.peopleCount', { count: list.filter((p) => p.role !== 'invited').length }) : null}
    >
      {list.map((p) => (
        <View key={p.user_id} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 44 }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/u/[username]', params: { username: p.username } })}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}
          >
            <Avatar uri={avatarPublicUrl(p.avatar_path)} name={p.display_name} size={32} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1}>{p.display_name}</Text>
              <Text variant="caption" tone="secondary">
                {tr(`routes.people.roles.${p.role}`)}
              </Text>
            </View>
          </Pressable>
          {isOwner && p.role === 'accepted' ? (
            <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.people.makeOwner', { name: p.display_name })} onPress={() => confirmTransfer(p.user_id, p.display_name)} hitSlop={8} style={{ padding: t.spacing.xs }}>
              <Crown size={18} color={t.colors.textSecondary} />
            </Pressable>
          ) : null}
          {isOwner && p.role !== 'owner' ? (
            <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.people.remove', { name: p.display_name })} onPress={() => remove.mutate(p.user_id)} hitSlop={8} style={{ padding: t.spacing.xs }}>
              <X size={18} color={t.colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      ))}
      {chat.data ? (
        <Button label={tr('routes.people.groupChat')} variant="secondary" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: chat.data ?? '' } })} />
      ) : null}
      {isOwner ? (
        <Button label={tr('routes.people.invite')} variant="secondary" onPress={() => router.push({ pathname: '/route-invite', params: { id: routeId } })} />
      ) : (
        <Button label={tr('routes.people.leave')} variant="ghost" onPress={leave} />
      )}
      <Text variant="caption" tone="secondary">
        {isOwner && list.some((p) => p.role === 'accepted') ? `${tr('routes.people.ownerNote')} ${tr('routes.people.transferHint')}` : tr(isOwner ? 'routes.people.ownerNote' : 'routes.people.memberNote')}
      </Text>
      {people.error || remove.error || transfer.error ? <InlineMessage tone="danger" text={tr(errorKey(people.error ?? remove.error ?? transfer.error))} /> : null}
    </CollapsibleSection>
  );
}
