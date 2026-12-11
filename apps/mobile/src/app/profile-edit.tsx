import { PROFILE_ACCENTS, formatBirthDate, type Interest, type LanguageCode, type ProfileAccentKey, type Skill, type TravelStyle, isTravelStyleChoice } from '@gezgin/shared';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, ErrorState, LoadingState, Screen } from '../components/ui';
import { useMyName, useMyProfile } from '../features/profile/api';
import { ProfileForm } from '../features/profile/ProfileForm';
import { errorKey } from '../lib/errors';

export default function ProfileEdit() {
  const { t } = useTranslation();
  const profile = useMyProfile();
  const name = useMyName();
  if (profile.isPending || name.isPending) return <LoadingState />;
  if (profile.isError || !profile.data) return <ErrorState messageKey={errorKey(profile.error)} onRetry={() => void profile.refetch()} />;
  const p = profile.data;
  return (
    <Screen>
      <Button label={t('usernameChange.title')} variant="secondary" onPress={() => router.push('/username-change')} />
      <Button label={t('profileLinks.title')} variant="secondary" onPress={() => router.push('/profile-links')} />
      <Button label={t('profileVerify.title')} variant="secondary" onPress={() => router.push('/verification')} />
      <ProfileForm
        mode="update"
        submitLabel={t('profile.edit.submit')}
        initial={{
          username: p.username,
          firstName: name.data?.firstName ?? '',
          lastName: name.data?.lastName ?? '',
          city: p.city ?? '',
          birthDate: formatBirthDate(p.birth_date),
          accent: (PROFILE_ACCENTS as readonly string[]).includes(p.accent) ? (p.accent as ProfileAccentKey) : 'forest',
          coverPath: p.cover_path,
          bio: p.bio,
          travelStyles: (p.travel_styles as TravelStyle[]).filter(isTravelStyleChoice),
          languages: p.languages as LanguageCode[],
          interests: p.interests as Interest[],
          skills: p.skills as Skill[],
          customSkills: p.custom_skills,
          avatarPath: p.avatar_path,
        }}
        onSaved={() => router.back()}
      />
    </Screen>
  );
}
