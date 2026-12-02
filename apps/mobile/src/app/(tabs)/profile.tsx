import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, ErrorState, LoadingState, Screen } from '../../components/ui';
import { useIsAdmin } from '../../features/places/api';
import { useMyProfile } from '../../features/profile/api';
import { useFollowRequests, useProfileView } from '../../features/social/api';
import { ProfileHeader } from '../../features/social/ProfileHeader';
import { ProfileTabs } from '../../features/social/ProfileTabs';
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
      {/* Compact action buttons that wrap, instead of full-width rows. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        <Button label={tr('profile.editButton')} variant="secondary" fullWidth={false} onPress={() => router.push('/profile-edit')} />
        {pending > 0 ? <Button label={tr('profile.requests.button', { count: pending })} fullWidth={false} onPress={() => router.push('/follow-requests')} /> : null}
        <Button label={tr('journeys.historyTitle')} variant="secondary" fullWidth={false} onPress={() => router.push('/journeys')} />
        <Button label={tr('sharing.title')} variant="secondary" fullWidth={false} onPress={() => router.push('/location-sharing')} />
        <Button label={tr('profile.submissionsButton')} variant="secondary" fullWidth={false} onPress={() => router.push('/submissions')} />
        {isAdmin ? <Button label={tr('profile.adminButton')} variant="secondary" fullWidth={false} onPress={() => router.push('/admin')} /> : null}
      </View>
      <ProfileTabs view={view.data} />
    </Screen>
  );
}
