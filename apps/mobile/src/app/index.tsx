import { Redirect } from 'expo-router';
import { useAuthStore } from '../features/auth/authStore';
import { useMyProfile } from '../features/profile/api';

/** Entry point: sends the user to the right place for their auth/profile state. */
export default function Index() {
  const session = useAuthStore((s) => s.session);
  const recovery = useAuthStore((s) => s.recovery);
  const profile = useMyProfile();
  if (!session) return <Redirect href="/welcome" />;
  if (recovery) return <Redirect href="/reset-password" />;
  if (profile.data === null) return <Redirect href="/profile-setup" />;
  return <Redirect href="/map" />;
}
