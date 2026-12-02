import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, ErrorState, LoadingState, Screen } from '../../components/ui';
import { useIsAdmin } from '../../features/places/api';
import { useMyProfile } from '../../features/profile/api';
import { useFollowRequests, useProfileView } from '../../features/social/api';
import { ProfileHeader } from '../../features/social/ProfileHeader';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/** My profile: the same header others see, plus my own shortcuts. */
export default function ProfileTab() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const profile = useMyProfile();
  const view = useProfileView(profile.data?.username);
  const requests = useFollowRequests();
  const isAdmin = useIsAdmin();
  if (profile.isPending || view.isPending) return <LoadingState />;
  if (profile.isError || view.isError || !view.data)
    return <ErrorState messageKey={errorKey(profile.error ?? view.error)} onRetry={() => void view.refetch()} />;
  const pending = requests.data?.length ?? 0;
  return (
    <Screen edges={[]}>
      <ProfileHeader view={view.data} />
      <View style={{ gap: t.spacing.sm }}>
        <Button label={tr('profile.editButton')} variant="secondary" onPress={() => router.push('/profile-edit')} />
        {pending > 0 ? <Button label={tr('profile.requests.button', { count: pending })} onPress={() => router.push('/follow-requests')} /> : null}
        <Button label={tr('myPlaces.saved')} variant="secondary" onPress={() => router.push({ pathname: '/my-places', params: { kind: 'saved' } })} />
        <Button label={tr('myPlaces.visited')} variant="secondary" onPress={() => router.push({ pathname: '/my-places', params: { kind: 'visited' } })} />
        <Button label={tr('profile.submissionsButton')} variant="secondary" onPress={() => router.push('/submissions')} />
        {isAdmin ? <Button label={tr('profile.adminButton')} onPress={() => router.push('/admin')} /> : null}
      </View>
    </Screen>
  );
}
