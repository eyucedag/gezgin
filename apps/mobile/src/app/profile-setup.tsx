import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Screen, Text } from '../components/ui';
import { signOut } from '../features/auth/api';
import { ProfileForm } from '../features/profile/ProfileForm';

export default function ProfileSetup() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Text tone="secondary">{t('profile.setup.subtitle')}</Text>
      <ProfileForm mode="create" submitLabel={t('profile.setup.submit')} onSaved={() => router.replace('/')} />
      <Button label={t('auth.signOut')} variant="ghost" onPress={() => void signOut()} />
    </Screen>
  );
}
