import type { Interest, LanguageCode, TravelStyle } from '@gezgin/shared';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ErrorState, LoadingState, Screen } from '../components/ui';
import { useMyProfile } from '../features/profile/api';
import { ProfileForm } from '../features/profile/ProfileForm';
import { errorKey } from '../lib/errors';

export default function ProfileEdit() {
  const { t } = useTranslation();
  const profile = useMyProfile();
  if (profile.isPending) return <LoadingState />;
  if (profile.isError || !profile.data) return <ErrorState messageKey={errorKey(profile.error)} onRetry={() => void profile.refetch()} />;
  const p = profile.data;
  return (
    <Screen>
      <ProfileForm
        mode="update"
        submitLabel={t('profile.edit.submit')}
        initial={{
          username: p.username,
          displayName: p.display_name,
          bio: p.bio,
          travelStyles: p.travel_styles as TravelStyle[],
          languages: p.languages as LanguageCode[],
          interests: p.interests as Interest[],
          avatarPath: p.avatar_path,
        }}
        onSaved={() => router.back()}
      />
    </Screen>
  );
}
