import { Stack, useLocalSearchParams } from 'expo-router';
import { Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { EmptyState, ErrorState, LoadingState } from '../components/ui';
import { useProfilePeople, type PeopleKind } from '../features/social/api';
import { PersonList } from '../features/social/PersonList';
import { errorKey } from '../lib/errors';

export default function People() {
  const { t: tr } = useTranslation();
  const params = useLocalSearchParams<{ userId: string; kind?: string; username?: string }>();
  const kind: PeopleKind = params.kind === 'following' || params.kind === 'mutual' ? params.kind : 'followers';
  const list = useProfilePeople(params.userId, kind);
  const title = tr(`profile.lists.${kind}`);
  const body = list.isPending ? (
    <LoadingState />
  ) : list.isError ? (
    <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />
  ) : (
    <PersonList people={list.data} empty={<EmptyState icon={Users} title={title} body={tr('profile.lists.empty')} />} />
  );
  return (
    <>
      <Stack.Screen options={{ title: params.username ? `${title} · @${params.username}` : title }} />
      {body}
    </>
  );
}
