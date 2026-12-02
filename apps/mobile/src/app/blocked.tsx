import { ShieldOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Button, EmptyState, ErrorState, InlineMessage, LoadingState } from '../components/ui';
import { useBlockedPeople, useSocialAction } from '../features/social/api';
import { PersonList } from '../features/social/PersonList';
import { errorKey } from '../lib/errors';

export default function Blocked() {
  const { t: tr } = useTranslation();
  const list = useBlockedPeople();
  const act = useSocialAction();
  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  return (
    <PersonList
      people={list.data}
      header={act.error ? <InlineMessage tone="danger" text={tr(errorKey(act.error))} /> : undefined}
      empty={<EmptyState icon={ShieldOff} title={tr('profile.blockedTitle')} body={tr('profile.blockedEmpty')} />}
      right={(p) => (
        <Button label={tr('profile.unblock')} variant="secondary" fullWidth={false} disabled={act.isPending} onPress={() => act.mutate({ kind: 'unblock', userId: p.id })} />
      )}
    />
  );
}
