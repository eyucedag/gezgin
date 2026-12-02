import { UserPlus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, EmptyState, ErrorState, InlineMessage, LoadingState } from '../components/ui';
import { useFollowRequests, useSocialAction } from '../features/social/api';
import { PersonList } from '../features/social/PersonList';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

export default function FollowRequests() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const list = useFollowRequests();
  const act = useSocialAction();
  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  return (
    <PersonList
      people={list.data}
      header={act.error ? <InlineMessage tone="danger" text={tr(errorKey(act.error))} /> : undefined}
      empty={<EmptyState icon={UserPlus} title={tr('profile.requests.title')} body={tr('profile.requests.empty')} />}
      right={(p) => (
        <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
          <Button label={tr('profile.requests.accept')} fullWidth={false} disabled={act.isPending} onPress={() => act.mutate({ kind: 'accept', userId: p.id })} />
          <Button label={tr('profile.requests.decline')} variant="ghost" fullWidth={false} disabled={act.isPending} onPress={() => act.mutate({ kind: 'decline', userId: p.id })} />
        </View>
      )}
    />
  );
}
