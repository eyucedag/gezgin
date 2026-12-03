import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, InlineMessage, Text, cardShadow } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useMyRouteInvites, useRouteMemberActions } from './members';

/** Pending route invites on the routes tab: join or decline. */
export function RouteInvites() {
  const invites = useMyRouteInvites();
  if (!invites.data || invites.data.length === 0) return null;
  return (
    <>
      {invites.data.map((i) => (
        <InviteCard key={i.route_id} routeId={i.route_id} title={i.title} owner={i.owner_name} />
      ))}
    </>
  );
}

function InviteCard({ routeId, title, owner }: { routeId: string; title: string; owner: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { respond } = useRouteMemberActions(routeId);
  return (
    <View style={{ padding: t.spacing.md, gap: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}>
      <Text variant="bodyStrong">{tr('routes.people.inviteFrom', { name: owner, title })}</Text>
      <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
        <Button label={tr('routes.people.accept')} fullWidth={false} loading={respond.isPending && respond.variables === true} onPress={() => respond.mutate(true)} />
        <Button label={tr('routes.people.decline')} variant="ghost" fullWidth={false} onPress={() => respond.mutate(false)} />
      </View>
      {respond.error ? <InlineMessage tone="danger" text={tr(errorKey(respond.error))} /> : null}
    </View>
  );
}
